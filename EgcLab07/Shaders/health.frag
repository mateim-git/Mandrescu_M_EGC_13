#version 330 core

in vec2 vUV;
out vec4 FragColor;

uniform bool uShowUV;
uniform float uTime;
uniform int uSegments;
uniform float uGap;
uniform float uHealth;
uniform float uTrail;
uniform float uFlash;

float roundedBox(vec2 p, vec2 halfSize, float radius)
{
    vec2 q = abs(p) - halfSize + radius;
    return length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0) - radius;
}

float coverage(float d)
{
    float width = max(fwidth(d) * 0.75, 0.0001);
    return 1.0 - smoothstep(-width, width, d);
}

float fillMask(float x, float amount)
{
    float edge = max(fwidth(x) * 0.75, 0.0001);
    return smoothstep(-edge, edge, amount - x)
        * smoothstep(0.0, edge, amount);
}

void main()
{
    vec2 p = (vUV * 2.0 - 1.0) * vec2(4.0 / 0.47, 1.0);
    float frame = coverage(roundedBox(p, vec2(8.35, 0.86), 0.43));
    if (uShowUV)
    {
        FragColor = vec4(vUV, 0.0, frame);
        return;
    }

    const float halfFill = 8.22;
    float well = coverage(roundedBox(p, vec2(halfFill, 0.73), 0.34));
    float x = (p.x + halfFill) / (2.0 * halfFill);
    float cell = x * float(uSegments);
    float joint = clamp(floor(cell + 0.5), 1.0, float(uSegments - 1));
    float separator = abs(joint - cell) - uGap * 0.5;
    float aa = max(fwidth(cell) * 0.75, 0.0001);
    float divider = 1.0 - smoothstep(-aa, aa, separator);

    vec3 red = vec3(0.93, 0.20, 0.19);
    vec3 yellow = vec3(1.0, 0.80, 0.09);
    vec3 green = vec3(0.36, 0.77, 0.28);
    vec3 color = mix(red, yellow, smoothstep(0.25, 0.48, uHealth));
    color = mix(color, green, smoothstep(0.49, 0.75, uHealth));
    float critical = 1.0 - smoothstep(0.20, 0.25, uHealth);
    float pulse = 0.75 + 0.25 * sin(uTime * 10.0);
    color *= mix(1.0, pulse, critical);
    color *= mix(0.79, 1.0, smoothstep(-0.73, 0.69, p.y));
    color = mix(color, vec3(1.0, 0.96, 0.85), uFlash * 0.75);

    vec3 border = mix(vec3(0.70, 0.73, 0.78), red,
        max(critical * (0.22 + 0.26 * pulse), uFlash * 0.55));
    float trailFill = fillMask(x, uTrail);
    vec3 trail = mix(vec3(0.07, 0.08, 0.11), vec3(0.95, 0.90, 0.76), trailFill);
    vec3 inside = mix(trail, color, fillMask(x, uHealth));
    inside *= 1.0 - 0.38 * divider * trailFill;
    vec3 result = mix(border, inside, well);
    FragColor = vec4(result, frame);
}
