#version 330 core

in vec2 vUV;
in vec3 vLocalPos;
out vec4 FragColor;

uniform bool uShowUV;
uniform float uTime;
uniform float uShield;
uniform float uShieldFlash;
uniform float uBandSpeed;
uniform vec3 uEnergyColor;
uniform vec3 uCameraLocal;

float gridLine(float coordinate, float halfWidth)
{
    float d = abs(fract(coordinate + 0.5) - 0.5);
    float aa = max(fwidth(coordinate) * 0.6, 0.0001);
    return 1.0 - smoothstep(max(0.0, halfWidth - aa), halfWidth + aa, d);
}

void main()
{
    vec3 normal = normalize(vLocalPos);
    vec3 toCamera = normalize(uCameraLocal - vLocalPos);
    float facing = dot(normal, toCamera);
    float edge = smoothstep(0.0, max(fwidth(facing), 0.045), abs(facing));
    float front = smoothstep(-0.06, 0.06, facing);
    if (uShowUV)
    {
        FragColor = vec4(vUV, 0.0, edge * front * uShield);
        return;
    }

    float latitude = vUV.y * 15.0;
    float longitude = vUV.x * 22.0;
    float rings = gridLine(latitude, 0.052);
    float meridians = gridLine(longitude, 0.040) * smoothstep(0.04, 0.20, length(normal.xz));
    float energy = 0.64 + 0.36 * sin(latitude * 1.10 - uTime * uBandSpeed * 4.0);
    float grid = max(rings * (0.29 + 0.23 * energy), meridians * 0.25);
    float flash = uShieldFlash;
    vec3 color = mix(uEnergyColor, vec3(0.73, 0.93, 1.0), flash * 0.78);
    float alpha = (0.045 + grid + flash * 0.24) * mix(0.46, 1.0, front);
    FragColor = vec4(color, alpha * edge * uShield);
}
