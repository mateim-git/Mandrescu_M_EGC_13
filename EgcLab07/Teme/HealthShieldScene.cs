// Varianta B: bara de viață și scutul
using OpenTK.Mathematics;
using OpenTK.Windowing.GraphicsLibraryFramework;

namespace Egc;

public sealed class HealthShieldScene : Scene
{
    private const string Hit = "lovitură";
    private const string Heal = "vindecare";
    private const string Shield = "scut";
    private const string MoveLeft = "deplasare la stânga";
    private const string MoveRight = "deplasare la dreapta";
    private const int MaxHealth = 100;
    private const float TrailHold = 0.65f;

    private readonly Tween _health = Tween.Float(1, 1, 0.32f, Easing.EaseOut);
    private Tween _trail = Tween.Float(1, 1, 0.40f, Easing.EaseInOut);
    private readonly Tween _shield = Tween.Float(0, 0, 0.35f, Easing.EaseInOut);
    private int _healthTarget = MaxHealth;
    private bool _shieldOn;
    private float _trailDelay;
    private float _hitFlash;
    private float _shieldFlash;

    private SceneObject _player = null!;
    private Material _barMaterial = null!;
    private Material _shieldMaterial = null!;

    public override string Name => "Temă B · Viață și scut";
    public override IEnumerable<string> ActionNames => new[] { Hit, Heal, Shield, MoveLeft, MoveRight };
    public override string Status => $"HP {_health.Scalar:P0} | Scut {(_shieldOn ? "activ" : "oprit")}";

    protected override void Load(Input input)
    {
        CameraPosition = new Vector3(0, 3.2f, 6.7f);
        CameraTarget = new Vector3(0, 1.65f, 0);

        input.Bind(Hit, Keys.J);
        input.Bind(Heal, Keys.K);
        input.Bind(Shield, Keys.Space);
        input.Bind(MoveLeft, Keys.A);
        input.Bind(MoveRight, Keys.D);

        _barMaterial = AddMaterial("viață", "procedural.vert", "health.frag")
            .Param("uSegments", 4, 16, 10)
            .Param("uGap", 0.02f, 0.18f, 0.045f);
        _barMaterial.Transparent = true;

        _shieldMaterial = AddMaterial("scut", "procedural.vert", "shield.frag")
            .Param("uBandSpeed", 0.15f, 2.5f, 0.85f);
        _shieldMaterial.Transparent = true;
        _shieldMaterial.Uniforms.Set("uEnergyColor", new Vector3(0.14f, 0.63f, 0.86f));

        Mesh grid = AddMesh(Shapes.Grid(10, 0.75f, new Color4(0.19f, 0.23f, 0.29f, 1.0f)));
        AddObject("teren", grid);

        _player = AddObject("personaj", null);
        _player.Transform.Position = new Vector3(0, 1.28f, 0);

        Mesh cube = AddMesh(Shapes.ShadedCube());
        SceneObject body = AddObject("cub", cube, _player);
        body.Tint = new Color4(0.32f, 0.52f, 0.89f, 1.0f);
        body.Transform.Scale = new Vector3(1.17f);

        Mesh sphere = AddMesh(Shapes.ShadedSphere(1.12f, 72, 48));
        AddObject("sferă de energie", sphere, _shieldMaterial).Parent = _player;

        Mesh quad = AddMesh(Shapes.Quad(4.0f, 0.47f));
        SceneObject bar = AddObject("bară de viață", quad, _barMaterial);
        bar.Parent = _player;
        bar.Transform.Position = new Vector3(0, 1.90f, 0.14f);

        UpdateUniforms();
    }

    public override void Update(float dt, Input input)
    {
        if (dt <= 0) return;

        Vector3 position = _player.Transform.Position;
        position.X = Math.Clamp(position.X + 2.5f * dt * input.Axis(MoveLeft, MoveRight), -2.0f, 2.0f);
        _player.Transform.Position = position;

        _health.Update(dt);
        _shield.Update(dt);
        _hitFlash *= MathF.Exp(-11.0f * dt);
        _shieldFlash *= MathF.Exp(-8.0f * dt);

        if (_trailDelay > 0)
        {
            float previousDelay = _trailDelay;
            _trailDelay = MathF.Max(0, _trailDelay - dt);
            if (_trailDelay == 0)
            {
                _trail.GoTo(_healthTarget / (float)MaxHealth, 0.40f);
                _trail.Update(dt - previousDelay);
            }
        }
        else
        {
            _trail.Update(dt);
        }

        if (input.WasPressed(Shield))
        {
            _shieldOn = !_shieldOn;
            _shield.GoTo(_shieldOn ? 1 : 0, 0.35f);
        }
        if (input.WasPressed(Hit) && _healthTarget > 0)
        {
            float previousFill = MathF.Max(_trail.Scalar, _health.Scalar);
            _trail = Tween.Float(previousFill, previousFill, 0.40f, Easing.EaseInOut);
            _trailDelay = TrailHold;
            ChangeHealth(_shieldOn ? -8 : -22);
            _hitFlash = 1;
            if (_shieldOn) _shieldFlash = 1;
        }
        if (input.WasPressed(Heal) && _healthTarget < MaxHealth)
        {
            ChangeHealth(18);
            if (_trailDelay == 0) _trail.GoTo(_healthTarget / (float)MaxHealth, 0.32f);
        }

        UpdateUniforms();
    }

    private void ChangeHealth(int amount)
    {
        _healthTarget = Math.Clamp(_healthTarget + amount, 0, MaxHealth);
        _health.GoTo(_healthTarget / (float)MaxHealth, 0.32f);
    }

    private void UpdateUniforms()
    {
        _barMaterial.Uniforms.Set("uHealth", _health.Scalar);
        _barMaterial.Uniforms.Set("uTrail", MathF.Max(_trail.Scalar, _health.Scalar));
        _barMaterial.Uniforms.Set("uFlash", _hitFlash);
        _shieldMaterial.Uniforms.Set("uShield", _shield.Scalar);
        _shieldMaterial.Uniforms.Set("uShieldFlash", _shieldFlash);
        _shieldMaterial.Uniforms.Set("uCameraLocal", CameraPosition - _player.Transform.Position);
    }

    public override IEnumerable<string> Describe()
    {
        foreach (string line in base.Describe()) yield return line;
        yield return $"Viață          : {_health.Scalar:P0}   țintă: {_healthTarget}/{MaxHealth}   urmă: {MathF.Max(_trail.Scalar, _health.Scalar):P0}";
        yield return $"Scut           : {(_shieldOn ? "activ" : "oprit")}   vizibilitate: {_shield.Scalar:P0}";
        yield return "Comenzi        : J lovitură · K vindecare · Space scut · A/D deplasare";
    }
}
