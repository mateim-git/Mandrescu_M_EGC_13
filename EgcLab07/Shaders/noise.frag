#version 330 core

// P6* (facultativ): zgomotul "valoare" (value noise) si marmura.

in vec3 vColor;
in vec2 vUV;

uniform bool uShowUV;
uniform float uTime;
uniform vec3 uColorA;        // culoarea de baza a marmurei
uniform vec3 uColorB;        // culoarea vinelor
uniform float uScale;        // marimea "granulelor" zgomotului
uniform float uTurbulence;   // cat de mult deformeaza zgomotul vinele

out vec4 FragColor;

// Un numar pseudo-aleator in [0, 1), acelasi de fiecare data pentru acelasi punct p.
float hash(vec2 p)
{
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

// Zgomotul: valori aleatoare in colturile unei grile, interpolate lin intre ele.
float valueNoise(vec2 p)
{
    vec2 cell = floor(p);
    vec2 f = fract(p);
    vec2 weight = f * f * (3.0 - 2.0 * f);
    float bottom = mix(hash(cell), hash(cell + vec2(1.0, 0.0)), weight.x);
    float top = mix(hash(cell + vec2(0.0, 1.0)), hash(cell + vec2(1.0, 1.0)), weight.x);
    return mix(bottom, top, weight.y);
}

// "Fractal Brownian motion": 5 straturi (octave) de zgomot, fiecare de doua ori mai fin si mai slab.
float fbm(vec2 p)
{
    float sum = 0.0;
    float amplitude = 0.5;
    for (int i = 0; i < 5; i++)
    {
        sum += amplitude * valueNoise(p);
        p *= 2.0;
        amplitude *= 0.5;
    }
    return sum;
}

void main()
{
    if (uShowUV)
    {
        FragColor = vec4(vUV, 0.0, 1.0);
        return;
    }

    vec2 p = vUV * uScale + vec2(uTime * 0.05, 0.0);

    float veins = 0.5 + 0.5 * sin(p.x * 3.0 + uTurbulence * fbm(p));
    float m = pow(1.0 - veins, 3.0);
    vec3 color = mix(uColorA, uColorB, m);
    FragColor = vec4(color * vColor, 1.0);
}
