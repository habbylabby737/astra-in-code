#include <metal_stdlib>
using namespace metal;

// In this camera one unit is half the frame width. The lens looks down -Z.
constant float pi = 3.141592654f, tau = 6.283185307f;
constant float3 ICE = float3(.12, .56, 1.4), SKY = float3(.036, .18, .89), PEARL = float3(.79, .97, 1.2),
                HONEY = float3(1.7, .60, .116), FIRE = float3(1.7, .24, .039),
                TEAL = float3(.025, .9, 1.16);
struct Params {
    uint w, h;
    float t, shutter;
    uint count;
    float jaw, music;
};
struct Vertex {
    packed_float3 p, n;
};
struct Point {
    float4 xyzMask;
    float4 rgbSize;
};
struct Star {
    float3 p, col;
};
float ramp(float a, float b, float x) {
    float t = saturate((x - a) / (b - a));
    return t * t * (3. - 2. * t);
}
float sq(float a) { return a * a; }
float bell(float d, float w) { return exp(-sq(d / w)); }
float2 turn(float2 v, float a) {
    float c = cos(a), s = sin(a);
    return float2(c * v.x - s * v.y, s * v.x + c * v.y);
}
uint scramble(uint u) {
    u ^= u >> 16;
    u *= 0x7feb352du;
    u ^= u >> 15;
    u *= 0x846ca68bu;
    u ^= u >> 16;
    return u;
}
float rnd(uint i) { return float(scramble(i) >> 8) * 5.960464477539063e-8; }
float3 rand3(uint i) { return float3(rnd(i), rnd(i + 655379u), rnd(i + 7543469u)); }
float noise(float2 p) {
    int2 q = int2(floor(p));
    float2 u = fract(p);
    u = u * u * (3. - 2. * u);
    uint i = uint(q.x) + 29387u * uint(q.y);
    return mix(mix(rnd(i), rnd(i + 1u), u.x), mix(rnd(i + 29387u), rnd(i + 29388u), u.x), u.y);
}
float fbm(float2 p) {
    float r = 0., w = .52;
    for (int i = 0; i < 5; i++) {
        r += w * noise(p);
        p = turn(p, .91) * 2.07 + 9.3;
        w *= .495;
    }
    return r;
}
Star blend(Star a, Star b, float m) { return {mix(a.p, b.p, m), mix(a.col, b.col, m)}; }
float3 rotate(float3 v, float yaw, float pitch, float roll) {
    v.yz = turn(v.yz, pitch);
    v.xz = turn(v.xz, -yaw);
    v.xy = turn(v.xy, roll);
    return v;
}

// The opening iris has radial fibres, lace at the collarette and two pools of pigment.
Star iris(uint i, float3 a, float3 b, float t) {
    uint strand = i / 210u;
    float3 h = rand3(strand * 271u + 22u);
    float r = a.x, ang = tau * h.x;
    float pulse = bell(t - .32, .18) - .6 * bell(t - .95, .35) + .32 * bell(t - 2.5, .34);
    float edge = .286 - .028 * pulse + .027 * sin(2.0 * t);
    float wave = sin(ang * 18. + sin(ang * 12.)) * .021 + .026 * sin(ang * 39. + 1.2);
    float drift = .017 * sin(ang * 45. + r * 6.) + .01 * sin(ang * 73. - r * 19. + .6 * t) +
                  .011 * sin(ang * 31. + r * 29.);
    float rad = mix(edge, .907 + .05 * cos(ang * 7. + .4) + .014 * sin(ang * 73.), r);
    rad += .003 * (a.y - .5) + wave * sin(pi * r);
    float phi = ang + .057 * sin(2.4 * r + ang * 8. + t * .81) + .25 * r +
                .004 * sin(ang * 193. + r * 30.) + .017 * sin(ang * 16. + r * 8.) + drift +
                .002 * (a.z - .5) + .092 * t;
    float2 q = float2(cos(phi), sin(phi));
    float fib = .17 + 2.2 * pow(h.y, 6.);
    float heat = bell(r, .066) + .62 * bell(r - .25 - wave * 1.3, .067) + .22 * pow(h.z, 9.);
    float3 pigment = mix(SKY, TEAL, .44 + .43 * sin(ang * 4. + 1.2 * r));
    pigment = mix(pigment, HONEY, saturate(heat + h.z * .23 - .135));
    float flux = .18 + .72 * sq(sin(ang * 68. + .4 * sin(ang * 143.) + r * 1.9));
    float3 col =
        pigment * (flux * fib + .1) * (.34 + .88 * bell(r - .46, .33)) * (1. - ramp(.76, 1., r) * .96);
    col += (HONEY * .72 + FIRE * .35) * (bell(r - .235 - wave * 1.2, .012) + .86 * bell(r - .012, .016));
    col += ICE * (.52 * bell(r - .79, .008) + .1 * bell(r - .65 + drift, .02));
    float3 p = float3(rad * q, .3 - .72 * rad * rad + .015 * b.x);
    if (b.z < .21) {
        p.xy += .21 * pow(a.y, 3.) * (b.xy - .5);
        p.z += .41 * (a.z - .5);
        col *= mix(.12, 2., pow(b.y, 14.));
    }
    if (b.z > .962) { // Circling sparks in the shadow of the pupil
        float rad2 = edge * (1. - .7 * pow(a.y, 3.));
        p = float3(rad2 * float2(cos(ang - .4 * t), sin(ang - .4 * t)), .3);
        col = HONEY * (.002 + .055 * pow(h.z, 6.)) * bell(rad2 - edge, .06);
    }
    p.xy *= 1.02 + .028 * sin(t * 1.6);
    p.xy += float2(.04 * sin(1.7 * t) - .048 * ramp(.22, .34, t) + .048 * ramp(.9, 1.1, t),
                   .106 + .024 * cos(2. * t));
    return {p, col * .106};
}

Star galaxy(uint i, float3 a, float3 b, float t) {
    float age = t - 4.58;
    float r = pow(a.x, 1.44);
    float d = .016 + .102 * pow(r, .63);
    float spiral = 4.95 * log(.13 + r) - age * .45 / (.36 + r);
    float spread = (b.x + b.y + b.z - 1.5);
    float arm = float(i % 4u) * pi * .5;
    float wide = a.z < .36 ? 1.36 : .37;
    float ang = spiral + arm + wide * spread + (a.z < .16 ? tau * b.z : 0.);
    float rr = r * 1.152;
    float2 coord = rr * float2(cos(ang), sin(ang));
    float cloud = fbm(coord * 11. + 5.);
    ang += .11 * sin(24. * rr + arm) + .22 * (cloud - .5);
    float3 p = float3(rr * cos(ang), rr * sin(ang),
                      d * .22 * (a.y + rnd(i + 6441u) + rnd(i + 262u) + rnd(i + 25404u) - 2.) +
                          .006 * sin(ang * 6. - r * 19.) * r);
    float3 col =
        mix(mix(FIRE, HONEY, saturate(r * 5.)), mix(ICE, SKY, r), ramp(.23, .64, r + .61 * (cloud - .5)));
    col += HONEY * .3 * bell(r - .45, .062) * sq(cloud);
    float dust = .013 + 2.8 * pow(ramp(.23, .93, cloud), 3.2);
    col *= dust * mix(1., .11, ramp(.53, 1., r)) * (.14 + 1.32 * r);
    col += float3(1.4, .99, .65) * bell(r, .085) * .14;
    if (a.z < .115) {
        p.z += r * spread * .6;
        col = mix(PEARL, HONEY, b.z) * (.06 + .3 * b.x) * r;
    }
    p.yz = turn(p.yz, .695 + .446 * sin(age * 2.23 + .43));
    p.xy = turn(p.xy, .44 + .41 * age);
    p.xy *= .91 * (1. + age * .19) * 4. / (4. - p.z);
    p.y += .08;
    return {p, col * .135};
}

// A swallowtail in local wing coordinates. u runs around the wing, v from root to rim.
float2 cubic(float2 a, float2 b, float2 c, float2 d, float t) {
    float s = 1. - t;
    return a * (s * s * s) + 3. * b * (s * s * t) + 3. * c * (s * t * t) + d * t * t * t;
}
Star butterfly(uint i, float3 a, float3 b, float t) {
    float side = (i % 2u == 0u) ? -1. : 1.;
    float age = t - 6.49;
    float u = a.x, v = sqrt(a.y), w = b.z;
    bool hi = a.z < .60;
    float2 rim;
    if (hi) {
        if (u < .45)
            rim = cubic(float2(.026, .136), float2(.30, .48), float2(.55, .598), float2(.955, .615),
                        u / .45);
        else
            rim = cubic(float2(.955, .615), float2(.927, .42), float2(.733, -.075), float2(.431, -.099),
                        (u - .45) / .55);
    } else {
        if (u < .5)
            rim = cubic(float2(.581, .048), float2(.781, -.145), float2(.499, -.47), float2(.307, -.48),
                        u * 2.);
        else
            rim = cubic(float2(.307, -.48), float2(.195, -.528), float2(.081, -.29), float2(.018, -.138),
                        (u - .5) * 2.);
        rim.y -= .324 * bell(u - .41, .021);
        rim.x += .098 * bell(u - .41, .021);
    }
    rim *= 1. - .023 * sq(sin(u * pi * (hi ? 15. : 12.))) * ramp(.42, .49, u);
    float2 xy = mix(float2(.012, hi ? .041 : -.02), rim, v);
    float fil = u * (hi ? 16. : 12.) + .14 * sin(v * 7. + u * 9.);
    float vein = abs(sin(pi * fil)), edge = 1. - v, oc = cos(pi * 2. * fil);
    float band = v + .032 * oc;
    float3 pigment = mix(float3(.25, .002, .91), float3(.002, .61, 1.65),
                         ramp(.08, .74, v + .19 * sin(9. * u + age * 3.)));
    if (!hi)
        pigment = mix(pigment, float3(.73, .023, .53), ramp(.25, .84, u));
    float3 col = pigment * (.05 + .63 * vein) * (.04 + 1.23 * bell(band - .555, .136)) *
                 (.32 + 1.14 * sq(sin(88. * u + v * 2.)));
    col += .28 * ICE * bell(vein, .098) + .24 * HONEY * bell(vein, .043);
    col += HONEY * (.7 * bell(edge, .022) + .73 * bell(band - .855, .028) * pow(vein, 3.));
    col += PEARL * (bell(band - .725, .034) * pow(vein, 6.) * .68 + .153 * bell(edge - .115, .009));
    col += float3(.1, .19, 1.2) * .07 * sq(sin(292. * u - 15. * v));
    float theta = .57 + .72 * sin(7.7 * age - .68) + .22 * sin(15.4 * age - .91) + .4 * xy.y + .22 * age;
    float3 p = float3(side * xy.x * cos(theta), xy.y,
                      xy.x * sin(theta) - .18 * xy.x * xy.x + .034 * sin(xy.y * 16.) * v);
    if (a.z > .977) {
        float limb = .016 * (1. - a.y * a.y);
        p = float3(limb * sin(a.x * tau), -.19 + .365 * a.y, limb * cos(a.x * tau));
        col = HONEY * .19 + PEARL * .07;
        if (a.z > .995) {
            float tip = ramp(.929, 1., a.y);
            float arc = a.y * (1. - .025 * tip);
            p = float3(side * (.01 + .119 * sq(arc)), .161 + .211 * arc, .089 * a.y);
            p += (.0018 + .011 * tip) * (b - .5);
            col = HONEY * (.129 + .44 * tip) + PEARL * (.082 + .14 * tip);
        }
    }
    if (w < .17) {
        float dep = pow(b.y, 3.) * (.75 + .16 * age);
        p += float3(side * (a.y - .35) * dep, -dep * (1.75 + .6 * sin(u * 9.)), (b.x - .5) * dep);
        col = mix(HONEY, ICE, a.y) * (.022 + sq(b.x) * .18);
    }
    p = rotate(p, .33 * sin(age * 3.), -.33 + .35 * age, .18 * sin(3.7 * age) - .18);
    p.xy *= 4. / (4. - p.z) * (.92 + .18 * sin(age * 2.4 + .1));
    p.xy += float2(-.13 * sin(age * 3.), .072 + .14 * sin(age * 3. + .64));
    return {p, col * .058};
}

// Portrait turn, a glance at the runaway point, a knowing tilt and a wink.
Star portrait(uint i, float3 a, float3 b, float t, device const Vertex *mesh, float jaw, float level,
              float elapsed) {
    float arrive = ramp(8.10, 10.51, t);
    float closer = ramp(12.18, 14.31, t);
    float wait = ramp(12.17, 12.68, t);
    float tease = ramp(14.71, 15.55, t);
    float wink = ramp(17.72, 18.32, t);
    float outro = ramp(18.32, 19.04, t);
    float side = (i % 2u == 0u) ? -1. : 1.;
    float gasp = ramp(11.48, 11.78, t) * (1. - ramp(12.35, 12.78, t));
    float reproach = bell(t - 13.04, .41);
    float reaction = bell(t - 11.89, .225);
    // Visemes on the speech track. Spark and decimal each have an eye line.
    float f = elapsed * 30.;
    float look = ramp(215., 226., f) * (1. - ramp(233., 242., f));
    float track = ramp(298., 311., f) * (1. - ramp(341., 350., f));
    float aim = look + .96 * track;
    float shock = bell(f - 231., 6.6) + .68 * bell(f - 243., 5.2);
    float protest = ramp(250., 258., f) * (1. - ramp(279., 295., f));
    float beat = bell(f - 259., 3.82) + .64 * bell(f - 270., 3.) + .76 * bell(f - 282., 4.);
    float frown = .88 * protest + .41 * shock;
    float stretch = .095 * shock + .131 * protest;
    float wide = bell(f - 195., 3.8) + bell(f - 243., 4.6) + bell(f - 262., 3.7) + bell(f - 297., 3.4) +
                 bell(f - 374., 4.7) + bell(f - 415., 4.1);
    float press = bell(f - 202., 1.45) + bell(f - 256.5, 1.14) + bell(f - 318., 1.94) +
                  bell(f - 361., 1.95) + bell(f - 391., 1.3) + bell(f - 403., 1.34) + bell(f - 410., 1.5);
    float roundLip = bell(f - 215., 2.55) + bell(f - 281.6, 3.35) + bell(f - 306.5, 2.39) +
                     .96 * bell(f - 248., 3.42) + bell(f - 365.1, 2.94) + bell(f - 388.5, 2.35) +
                     bell(f - 400., 2.56) + bell(f - 407., 2.34);
    float purse = bell(f - 388.5, 2.19) + bell(f - 400.4, 2.30) + .48 * bell(f - 365., 2.03);
    frown += .72 * purse;
    float syllable = bell(f - 193., 2.37) + bell(f - 206., 2.4) + bell(f - 235., 2.4) +
                     bell(f - 259., 2.97) + bell(f - 282., 2.68) + bell(f - 313., 2.68) +
                     bell(f - 365., 2.61) + bell(f - 394., 2.56);
    jaw = saturate(.74 * jaw + .50 * syllable + .16 * roundLip + .292 * purse + .085 * wide + .23 * shock +
                   .18 * beat) *
          (1. - saturate(press));
    float yaw = mix(1.21, .52, arrive) - .115 * sin(1.26 * (t - 10.25)) * arrive - .126 * wait -
                .079 * tease - .176 * gasp + .071 * reproach + .137 * aim +
                .115 * protest * sin((f - 249.) * .29);
    float tilt = .06 - .06 * arrive + .046 * sin(t * 1.69) + .075 * wait - .109 * tease - .11 * reaction +
                 .061 * reproach + .183 * aim + .081 * beat - .032 * shock;
    float roll = .14 - .09 * arrive + .038 * sin(t * 2.) + .053 * wait - .154 * tease + .092 * wink +
                 .133 * reproach - .095 * gasp - .063 * aim - .077 * shock + .051 * protest;
    yaw *= 1. - outro;
    tilt *= 1. - outro;
    roll *= 1. - outro;
    float scale = (.73 - .150 * arrive + .037 * closer + .038 * wait - .048 * wink - .043 * reaction +
                   .032 * beat - .024 * shock) *
                  (1. + outro * outro * 11.);
    float3 p, col;
    float open = 1. - bell(t - 11.43, .087) - bell(t - 14.59, .16) - bell(t - 17.03, .124);
    open *= ramp(9.74, 10.34, t);
    float warmth = ramp(15.53, 16.65, t) * (.67 + .33 * bell(t - 17.64, .72));
    open += .136 * gasp - .062 * aim - .092 * warmth + .126 * shock - .148 * protest + .099 * beat;
    open = max(.0f, open);
    open *= 1. - .97 * bell(t - 18.02, .161) * ((i < 3520000u ? mesh[i].p.x : side) > 0. ? 1. : 0.);
    if (i < 3520000u) {
        Vertex v = mesh[i];
        p = v.p;
        float3 n = v.n;
        float ax = abs(p.x);
        float playful = bell(t - 18.02, .239) * step(0., p.x);
        float smile = .13 + .294 * tease + .72 * playful + .31 * bell(t - 16.63, .68) + .12 * closer -
                      .51 * gasp + .158 * warmth + .23 * wide - .45 * roundLip - frown;
        float lift = .067 * gasp + .024 * shock + (.075 * step(0., p.x) - .055) * protest +
                     .044 * step(p.x, 0.) * reproach - .032 * playful + .04 * aim * step(p.x, 0.);
        float lid = bell(ax - .33, .14) * bell(p.y, .106) * ramp(.68, .78, p.z);
        float upper = ramp(-.018, .023, p.y);
        p.y -= lid * (.008 * upper + (1. - open) * (.048 * upper - .036 * (1. - upper)));
        p.z += lid * (1. - open) * .011;
        float brow = bell(ax - .324, .188) * bell(p.y - .15, .112) * ramp(.68, .772, p.z);
        p.y += brow * (.013 * wait + .031 * tease * step(0., p.x) + lift);
        float lips = bell(ax - .234, .14) * bell(p.y + .654, .15) * ramp(.65, .91, p.z);
        p.y += .038 * lips * smile + .007 * lips;
        float line = -.679 + .019 * bell(ax - .27, .13) - .012 * ramp(.116, .249, ax) +
                     .038 * bell(ax - .234, .14) * smile;
        float jawMask = bell(ax, .188) * ramp(.806, .926, p.z);
        float clearance = (p.y - line);
        float aperture = (.012 * gasp + (.089 + .04 * shock + .024 * beat + .033 * purse) * jaw) *
                         jawMask * (1. - (.35 * roundLip + .33 * purse) * ramp(.049, .17, ax));
        p.y += aperture * (.23 * bell(clearance, .095) -
                           .94 * ramp(.005, -.005, clearance) * ramp(-.65, -.165, clearance));
        p.z += jawMask * .025 * jaw * bell(clearance, .115);
        p.y -= .051 * jaw * bell(ax, .405) * bell(p.y + 1.04, .212) * ramp(.36, .65, p.z);
        // Reflected light beneath the upper lip catches the front of the teeth.
        float teeth = bell(clearance - .001, .0032) * ramp(.16, .11, ax) * ramp(.17, .46, jaw) *
                      ramp(.872, .959, p.z);
        float3 nn = rotate(n, yaw, tilt, roll);
        float3 key = normalize(float3(-.68, 1.08, .92 + .10 * sin(t)));
        float3 rimKey = normalize(float3(1., .56, -.34));
        float nv = saturate(nn.z), nd = saturate(.24 + .76 * dot(nn, key)), nr = saturate(dot(nn, rimKey));
        float spec = pow(saturate(dot(nn, normalize(key + float3(0., 0., 1.)))), 31.);
        float rim = pow(1. - nv, 3.);
        float region = ramp(-2.16, -1.07, p.y) * ramp(-.88, .27, p.z);
        float2 s = p.xy + float2(p.z, 0) * .42;
        float ink = fbm(s * 4. + .32 * sin(t * .45));
        float wave = sin((s.y + .42 * s.x + .45 * ink) * 49. + p.z * 8. - 2. * t);
        float glint = pow(saturate(wave), 13.);
        float mask = ramp(.52, .71, p.z);
        float apple = bell(ax - .437, .22) * bell(p.y + .27, .20);
        float3 peach = float3(1., .42, .38);
        float3 opal = float3(.48, .56, 1.03);
        float3 skin = mix(opal, peach, .37 + .48 * apple);
        col = skin * (.013 + .50 * nd * nd * nd) + float3(.021, .035, .126) * (.38 + .43 * (1. - nd));
        col += PEARL * (.036 * nd + .28 * spec);
        col += HONEY * (pow(nr, 3.) * 1.17 + .026 * glint + .14 * rim * nr);
        col += mix(ICE, HONEY, ramp(.13, .8, nn.x)) * 1.81 * rim;
        col += HONEY * (.63 * pow(saturate(ink * 1.25), 11.)) * apple;
        float dust = .68 + .31 * a.x + .16 * ink + .91 * pow(a.x, 12.);
        float nose = bell(ax, .195) * bell(p.y + .30, .226) * ramp(.66, .88, p.z);
        col = mix(col, float3(.46, .29, .38) * (.15 + .78 * nd) + .10 * spec, nose * .52);
        float nostril = bell(ax - .099, .064) * bell(p.y + .398, .036) * ramp(.788, .935, p.z);
        col *= 1. - .85 * nostril;
        float lipsY = clearance - .008 * bell(ax - .24, .138);
        float high = .064 + .014 * bell(ax - .075, .037) - .021 * bell(ax, .044);
        float lipstick = ramp(.012, -.019, max(lipsY - high, -lipsY - .074) + sq(ax / .268) * .076) *
                         ramp(.29, .23, ax) * mask;
        float3 garnet = float3(.31, .061, .094) * (.40 + .62 * nd + .24 * ramp(.01, -.02, lipsY));
        garnet += float3(.27, .19, .15) * bell(lipsY + .049, .014) * bell(ax, .119);
        col = mix(col, garnet, lipstick);
        col *= 1. - .93 * bell(lipsY, .011) * ramp(.262, .187, ax) * mask;
        col += float3(.05, .042, .045) * teeth * (1. - .69 * roundLip);
        float eyebrowCurve =
            .14 + lift + (.038 + .026 * gasp) * cos((ax - .361) * 8.3) - .071 * ramp(.391, .563, ax);
        float arch = bell(p.y - eyebrowCurve, .026 - .015 * ramp(.38, .55, ax)) * ramp(.124, .18, ax) *
                     ramp(.565, .44, ax) * mask;
        col *= 1. - .976 * sqrt(arch);
        float e = (ax - .321) / .154;
        float eyeshape = saturate(1. - sq(e));
        float eyeline = .050 * eyeshape * open - .003 + .012 * e - .030 * (1. - open);
        float eyelash = bell(p.y - eyeline, .018) * ramp(.171, .222, ax) * ramp(.53, .435, ax) * mask;
        col *= 1. - .55 * lid;
        col *= 1. - .996 * sqrt(eyelash);
        col *= 1. - .67 * (1. - saturate(open)) * lid;
        col = mix(col, float3(.19, .10, .22) * (.3 + .64 * nd),
                  (1. - ramp(.1, .6, open)) * eyeshape * mask * bell(p.y - .005, .060));
        col += float3(1.4, .74, .33) * bell(p.y - eyeline - .029, .010) * eyeshape * mask * .32 *
               ramp(.38, .86, open);
        col += HONEY *
               (.42 * bell(p.x, .010) * bell(p.y - .346, .112) +
                .50 * bell(p.x, .12) * bell(p.y - .346, .007)) *
               mask;
        col += HONEY * .69 * bell(p.y - .347, .024) * bell(p.x, .024) * mask;
        col += float3(1.5, .82, .39) * (.12 + pow(b.x, 78.) * 17.) * apple * mask *
               bell(p.y + .198, .068) * bell(ax - .427, .196);
        col *= 1. - .21 * bell(ax - .33, .185) * bell(p.y - .075, .051) * mask;
        col *= .092 * dust * region * mix(.013, .12 + .94 * nv, ramp(-.01, .27, nn.z));
        float stray = pow(b.z, 28.) * (1. - .995 * bell(p.x, .85) * bell(p.y + .14, 1.39));
        p += n * (.0013 * (b.x - .5) + .035 * stray);
        p.y += .074 * smile * bell(ax - .43, .213) * bell(p.y + .213, .187) * mask;
        p.x *= 1. + (.099 * smile - .117 * gasp - stretch - .372 * roundLip - .193 * purse + .128 * wide -
                     .032 * jaw - .086 * press) *
                        bell(p.y + .661, .142) * bell(ax, .32) * mask;
        p.z += .048 * roundLip * bell(p.y + .672, .101) * jawMask;
        p.y += .013 * press * sign(-.67 - p.y) * jawMask * bell(p.y + .67, .10);
        p.x *= 1. - .071 * ramp(-.43, -1.12, p.y) - .086 * nose;
        p.y += .087 * ramp(-.11, -1.18, p.y) * ramp(-.35, .55, p.z) + .011 * nose;
        p.z -= .093 * nose + .029 * jawMask + .028 * bell(ax, .31) * bell(p.y + .61, .23);
        if (p.y < -1.08)
            p += .25 * sq(p.y + 1.08) * (a - .5);
        p = rotate(p, yaw, tilt, roll);
    } else if (i < 3640000u) {
        // Light on a curved cornea and a genuine dark pupil.
        float2 q = float2(.157, .073) * (2. * a.xy - 1.);
        float glance = wait - tease;
        float2 v =
            q - float2(-(.091 * yaw + .004) - .007 * side + .071 * track + .044 * look +
                           .008 * bell(f - 237., 2.7) - .005 * bell(f - 389., 3.81),
                       -.028 * tilt - .004 * glance + .007 - .011 * aim + .013 * shock - .003 * beat);
        float r = length(v);
        float e = side * q.x / .148;
        v.y -= .0035 * sin(9. * t) * warmth;
        float aperture = saturate(1. - e * e);
        float eyelid = .012 * e - .002 - .028 * (1. - open) - .004 * aim + .005 * warmth;
        // Bound the iris by two asymmetric lids. Feather toward the wet line
        // before reaching the lower lid so the cornea cannot shine through skin.
        float upperLid = eyelid + .046 * open * aperture;
        float lowerLid = .009 * e - .002 - .028 * (1. - open) - (.0285 - .005 * aim) * open * aperture;
        float inside = min(upperLid - q.y, q.y - lowerLid);
        float window = ramp(-.003, .006, inside) * ramp(1., .82, abs(e)) * open;
        col = mix(float3(.394, .361, .446) * (.38 + .69 * aperture), float3(.004, .009, .037),
                  ramp(.073, .057, r));
        float ridge = sin(atan2(v.y, v.x) * 73. + r * 73.);
        col += float3(.126, .47, .89) * bell(r - .052, .014) * (1.29 + 1.47 * ridge * ridge) *
               saturate(.72 - 11. * v.y);
        col += HONEY * .22 * bell(r - .042, .005);
        col += PEARL * (4.91 + 1.13 * sin(4.8 * t)) *
               bell(length(v - float2(-.015 - .025 * yaw + .012 * aim, .014 - .029 * tilt)), .0084);
        col += HONEY * 2.6 * bell(length(v - float2(.027, -.029)), .006);
        col *= .0076 * window * ramp(.062, .014, q.y - eyelid) * (.83 + .17 * aperture);
        col *= .49 + .51 * ramp(.0, .016, inside);
        col += PEARL * .00046 * bell(q.y - lowerLid, .002) * aperture * open;
        p = float3(side * .323 + q.x, q.y,
                   .809 - .48 * side * q.x * abs(q.x) - 1.59 * dot(q, q) - .116 * side * q.x -
                       .073 * (1. - saturate(open)));
        float closed = 1. - ramp(.17, .73, open);
        float sheen = bell(q.y - .006, .024) * .26 + .033;
        float sash = bell(q.y + .019 + .018 * aperture - .014 * e, .009);
        float mask = ramp(.064, .029, abs(q.y)) * ramp(.97, .54, abs(e));
        float3 lid = mix(float3(.107, .058, .124), float3(.67, .29, .106), sheen) * .006;
        col = mix(col, lid * (1. - .97 * sash) * mask, closed);
        p.z += .084 * closed;
        p = rotate(p, yaw, tilt, roll);
    } else if (i < 3705536u) {
        // A curved dental arch and reflected light on the tongue, behind the lip mesh.
        // Reuse the same jaw motion so the inside disappears between syllables.
        float x = .406 * (a.x - .5), ax = abs(x);
        float smile = .13 + .294 * tease + .72 * bell(t - 18.02, .239) * step(0., x) +
                      .31 * bell(t - 16.63, .68) + .12 * closer - .51 * gasp + .158 * warmth + .23 * wide -
                      .45 * roundLip - frown;
        float jawMask = bell(ax, .188);
        float line = -.679 + .019 * bell(ax - .27, .13) - .012 * ramp(.116, .249, ax) +
                     .038 * bell(ax - .234, .14) * smile;
        float aperture = (.012 * gasp + (.089 + .04 * shock + .024 * beat + .033 * purse) * jaw) *
                         jawMask * (1. - (.35 * roundLip + .33 * purse) * ramp(.049, .17, ax));
        float v = a.y;
        float y = line + (.266 - v * 1.04) * aperture;
        float z = .987 - 2.26 * x * x + jawMask * .025 * jaw - .009 * v;
        float surface = 1. - ramp(.74, 1., abs(x) / .203);
        float grout = pow(.5 + .5 * cos(ax * (76. + ax * 118.)), 13.);
        float enamel = ramp(.43, .35, v + .031 * grout) * ramp(.28, .052, ax) * ramp(.075, .25, jaw);
        float3 ivory = float3(1.0, .84, .76) * (.71 - .22 * grout + .29 * bell(v - .31, .13));
        float3 tissue = float3(.245, .041, .088) * bell(v - .90, .225);
        col = mix(tissue, ivory, enamel) * .006 * surface * ramp(.006, .044, aperture) *
              (1. - .52 * roundLip - .48 * purse) * (.71 + .54 * b.x);
        x *= 1. + (.099 * smile - .117 * gasp - stretch - .372 * roundLip - .193 * purse + .128 * wide -
                   .032 * jaw - .086 * press) *
                      bell(y + .661, .142) * bell(ax, .32);
        z += .048 * roundLip * bell(y + .672, .101) * jawMask;
        x *= 1. - .071 * ramp(-.43, -1.12, y);
        y += .087 * ramp(-.11, -1.18, y);
        z -= .029 * jawMask + .028 * bell(ax, .31) * bell(y + .61, .23);
        p = rotate(float3(x, y, z), yaw, tilt, roll);
    } else if (i < 5960000u) {
        // Silk strands pair off at the crown, then stream behind the cheekbones.
        uint j = (i - 3640000u) / 256u;
        float3 h = rand3(j * 32771u + 8u);
        float u = (float(i % 256u) + a.y) / 256.;
        float wave = .14 * sin(h.x * 9. + u * 4. - t * .79);
        float r = .72 + .76 * pow(h.y, 3.) + .16 * u;
        float phi = mix(.052, .91, h.x) + u * (1.26 + .74 * h.z);
        p.x = side * (sin(phi) * r + u * u * (.42 + .43 * cos(u * 9. + t + h.x * 4.)));
        p.y = (1.04 + .59 * h.y) * cos(phi) + .49 * u + .54 * u * sin(u * 6. + h.x * 5. + t * .61) + wave;
        p.z = .62 - 1.58 * u - .88 * h.x + .26 * sin(u * 6. + h.x * 2. + t * .5);
        p += .0022 * (b - .5) + .034 * pow(h.y, 5.) * (b - .5);
        float curl = .38 * sin(u * 5.1 + .7 * t + h.y * 2.2);
        p.y += curl * u + .37 * h.y + .31 * sin(2.4 * h.x + .5 * t + 4. * u) * sin(u * pi);
        p.x += side * sq(u) * .48 * sin(u * 6.7 + t * .81 + h.y * 4.);
        p.x += .41 * sin(t * .84 + 2. * u + .98 * h.y) * sin(u * pi);
        p.y -= .29 + .23 * h.x;
        p.z -= .15;
        p.z += .15 * cos(h.x * 5.2 + u * 5.7 + 1.2 * t);

        float l = pow(.5 + .5 * sin(19. * u + h.x * 11. + .26 * t + h.y * 3.), 3.);
        col = mix(ICE * .58, HONEY, h.z > .63 ? .97 : .04) * (.23 + 3.11 * pow(h.z, 12.)) *
              (.024 + .30 * l + .036 * h.x) * (.17 + 1.05 * sin(u * pi)) * (.36 + 1.39 * pow(a.x, 7.));
        p = rotate(p, .54 * yaw, .71 * tilt, roll);
        if (j % 10u < 9u) {
            // Comb sheets of fibre in three dimensions around a side part.
            float lock = floor(h.x * 19.) / 19.;
            float strand = h.x - lock - .027;
            float layer = h.y * .54 + lock * .46;
            float lift = .17 * layer + .047 * sin(34. * lock + t * .53);
            float phi = u * 1.53;
            float sweep = .22 * sin(pi * u) * sin(6. * u + 4. * layer + t * .69);
            float bend = sin(phi * 2.6);
            float depart = ramp(0., .42 + .16 * layer, u);
            float fall = ramp(.38, 1., u);
            p.x = (-.18 + strand * 1.47 + .013 * cos(h.y * 7.5) + .018 * (h.z - .5)) * (1. - depart) +
                  side * ((.691 + .41 * layer + .12 * sin(18. * lock)) * depart +
                          fall * (.36 + .21 * sin(t * .82 + 3. * layer))) +
                  sweep * .34;
            p.y = .55 + .196 * sin(4.72 * u) + lift + .43 * layer - 2.31 * pow(u, 1.92);
            p.z = .979 - .62 * layer + .174 * sin(u * 6.12) - .395 * depart +
                  .122 * sin(phi * 3. + .77 * t + 4.3 * layer) * u;
            p.x += side * .18 * sin(8. * u + 12. * layer + t * .61) * u;
            p.y += .13 * sq(u) * sin(t * .79 + 5. * layer) + strand * .55;
            p.z += strand * .35;
            p += .0173 * (b - .5);
            float flash = pow(.5 + .5 * cos(15. * u + 4. * layer + 2. * lock - .77 * t), 6.);
            float3 hue = mix(float3(.21, .48, 1.04), float3(1.21, .49, .18), ramp(.31, .85, layer));
            if (h.z > .981)
                hue = HONEY * 3.;
            col = hue * (.042 + .391 * flash + .11 * u) * (.43 + 2.74 * pow(h.z, 5.)) *
                  (.45 + pow(a.x, 4.)) * ramp(0., .100, u) * ramp(1., .63, u);
            p = rotate(p, yaw, tilt, roll);
        }
        if (j % 16u == 1u) { // orbital ribbons
            float ph = tau * a.x + .31 * t;
            float song = ramp(11.76, 12.43, t) * (1. - ramp(14.31, 14.55, t));
            float radius = 1.33 + .033 * (h.y - .5) + .66 * floor(h.z * 4.) * .52;
            radius += song * level * (.18 * sin(32. * ph - t * 5.6) + .05 * sin(61. * ph + t * 10.));
            p = float3(radius * cos(ph), radius * sin(ph), .018 * (b.y - .5));
            p.yz = turn(p.yz, 1.14 + .16 * cos(t * .73) + .037 * h.y);
            p.xy = turn(p.xy, .33 + .17 * sin(.59 * t));
            p.y += .29 + .24 * cos(t * .8);
            col = mix(HONEY, ICE, h.z) * (.018 + .128 * pow(abs(sin(2. * ph + .52 * t)), 8.)) *
                  (1. + level * (.7 + 6. * song));
        }
    } else {
        p = 3.55 * (a - .5);
        p.x += .26 * cos(t * .4 + b.z * 7.);
        p.y += .19 * sin(t * .5 + b.x * 7.);
        p.z -= .15;
        col = mix(HONEY, ICE, b.z) * (.002 + .26 * pow(b.y, 8.));
    }
    p.xy *= scale * 4.9 / (5.5 - p.z);
    p.xy += float2(-.414 * yaw - .265 * outro * scale,
                   .147 + .115 * arrive - .008 * closer - .015 * wait + .014 * sin(t * 2.));
    return {p, col * (.78 + wait * .26)};
}

kernel void project(uint k [[thread_position_in_grid]], constant Params &s [[buffer(0)]],
                    device const Vertex *mesh [[buffer(1)]], device Point *points [[buffer(2)]],
                    device atomic_uint *depth [[buffer(3)]]) {
    uint i = s.count == 6300000 ? k : uint(ulong(k) * 6300000ul / s.count);
    float3 a = rand3(i * 79u + 33u), b = rand3(i * 1123u + 8457u);
    float elapsed = s.t + s.shutter * (rnd(i * 1787u) - .5);
    // At 6.3 seconds of real playback she meets the eye.
    float t = elapsed < 6.3
                  ? 2.0 + elapsed * (8.42 / 6.3)
                  : min(18.24f, 10.42f + (elapsed - 6.30f) * 1.064f - .698f * ramp(9.47, 11.65, elapsed));
    bool reprise = s.t > 18.35;
    if (reprise)
        t = 2. + (elapsed - 19.20) * (8.42 / 6.3);
    float time = t;
    Star star;
    float body = 0.;
    if (t < 3.91) {
        star = iris(i, a, b, time);
        if (reprise) {
            float u = ramp(19.2, 18.35, elapsed);
            float scale = 1. + 6.4 * u * u;
            float2 center = float2(.04 * sin(1.7 * t), .106 + .024 * cos(2. * t));
            star.p.xy = center + (star.p.xy - center) * scale;
            star.col *= scale * scale;
        }
        float push = ramp(2.98, 3.88, t) * step(t, 4.);
        star.p.xy *= 1. + 3.91 * sq(push);
        star.col *= 1. - ramp(.45, 1., push);
    }
    if (t > 3.25 && t < 5.96) {
        Star g = galaxy(i, a, b, t);
        float m = ramp(3.34 + .29 * b.y, 3.86 + .21 * b.y, t);
        if (t < 3.91 && m < .42) {
            star.col *= 1. - ramp(.1, .42, m);
        } else {
            star = g;
            star.p.xy *= .29 + .71 * ramp(3.54, 4.38, t);
            star.col *= ramp(3.4, 4.15, t);
        }
    }
    if (t >= 5.02 && t < 8.98) {
        Star wing = butterfly(i, a, b, t);
        float m = ramp(5.02 + .38 * b.z, 5.53 + .42 * b.z, t);
        if (m < 1.) {
            float arc = sin(m * pi);
            star = blend(star, wing, m);
            star.p.xy = turn(star.p.xy, -.53 * arc);
            star.p += .053 * arc * (b - .5);
            star.col *= .62 + .38 * sq(2. * m - 1.);
        } else
            star = wing;
    }
    if (t >= 7.01 && t < 19.1) {
        Star face = portrait(i, a, b, t, mesh, s.jaw, s.music, elapsed);
        float m = ramp(7.01 + .76 * b.y, 7.90 + 1.07 * b.y, t);
        if (m < 1.) {
            float arc = sin(m * pi);
            star = blend(star, face, m);
            float2 v = normalize(face.p.xy + float2(.00013, .00016));
            star.p.xy += arc * (.28 * v + .21 * float2(v.y, -v.x) + .15 * (b.xz - .5));
            star.p.xy = turn(star.p.xy, .57 * arc);
            star.p.z += arc * (b.x - .5);
            star.col *= 1. - .38 * arc;
        } else
            star = face;
        body = ramp(.63, .99, m);
    }
    // A diffuse depth population remains in every shot.
    if (i > 6150000u) {
        float angle = tau * a.x + .18 * sin(t * .327);
        star.p = float3(turn((b.xy - .5) * 3.5, angle * .13), a.z * 3.7 - 2.56);
        star.p.xy *= 3.9 / (4.1 - star.p.z);
        star.col = mix(HONEY, ICE, a.y) * (.042 * pow(b.z, 5.) + 2.2 * pow(b.z, 175.));
        body = ramp(7.2, 8.6, t);
    }
    float sparkle = pow(rnd(i * 3233u + 1u), 160.);
    float gleam = sq(.5 + .5 * sin(a.y * 124.4 + 4.4 * t + 1.6 * cos(3.1 * t + b.z * 5.)));
    float size = (sparkle > .73 && b.z > .47) ? (1.23 + 1.76 * gleam) : .56;
    if (i > 6150000u && b.z > .994) {
        size = 1.29 + .81 * gleam;
        star.col *= .39 + 1.46 * gleam;
    }
    float energy = (.72 + .44 * a.x + sparkle * (1.13 + 11.2 * gleam)) * (s.w / 1080.) * (s.w / 1080.) *
                   6300000. / s.count;
    float2 pixel = float2(.5 * s.w, .5 * s.h) + star.p.xy * float2(.5 * s.w, -.5 * s.w);
    points[k] = {float4(pixel, star.p.z, body), float4(max(star.col * energy, 0.), size)};
    if (body > .5 &&
        (i < 3520000u || (i < 3640000u && length(star.col) > .00018) ||
         (i >= 3705536u && i < 5960000u && ((i - 3640000u) / 256u) % 10u < 9u &&
          ((i - 3640000u) / 256u) % 16u != 1u)) &&
        all(pixel >= 0.) && all(pixel < float2(s.w, s.h))) {
        atomic_fetch_max_explicit(depth + uint(pixel.x) + uint(pixel.y) * s.w,
                                  uint((4. + star.p.z) * 200000.), memory_order_relaxed);
    }
}

void add(device atomic_uint *light, int index, float3 rgb, float w) {
    uint3 c = uint3(min(480., rgb * w) * 32768. + .5);
    atomic_fetch_add_explicit(light + 3 * index, c.x, memory_order_relaxed);
    atomic_fetch_add_explicit(light + 3 * index + 1, c.y, memory_order_relaxed);
    atomic_fetch_add_explicit(light + 3 * index + 2, c.z, memory_order_relaxed);
}
kernel void expose(uint i [[thread_position_in_grid]], constant Params &s [[buffer(0)]],
                   device const Point *points [[buffer(2)]], device atomic_uint *depth [[buffer(3)]],
                   device atomic_uint *light [[buffer(4)]]) {
    Point q = points[i];
    float2 pos = q.xyzMask.xy;
    if (any(pos < 4.) || any(pos >= float2(s.w, s.h) - 4.))
        return;
    int2 xy = int2(pos);
    float2 f = fract(pos);
    int offset = xy.y * int(s.w) + xy.x;
    float3 col = q.rgbSize.rgb;
    if (q.xyzMask.w > .001) {
        uint mx = 0;
        for (int j = -1; j <= 1; ++j)
            for (int k = -1; k <= 1; ++k)
                mx =
                    max(mx, atomic_load_explicit(depth + offset + j * int(s.w) + k, memory_order_relaxed));
        float delta = float(mx) / 200000. - 4. - q.xyzMask.z;
        col *= mix(1., .002, q.xyzMask.w * ramp(.019, .068, delta));
    }
    if (col.r + col.g + col.b < .000036)
        return;
    if (q.rgbSize.w > .95) {
        float width = q.rgbSize.w;
        for (int y = -3; y <= 3; y++)
            for (int x = -3; x <= 3; x++) {
                float2 u = float2(x, y) - f;
                float a = exp(-dot(u, u) / (width * width)) / (width * width);
                add(light, offset + x + y * int(s.w), col, .95 * a);
            }
    } else {
        add(light, offset, col, (1. - f.x) * (1. - f.y));
        add(light, offset + 1, col, f.x * (1. - f.y));
        add(light, offset + s.w, col, (1. - f.x) * f.y);
        add(light, offset + 1 + s.w, col, f.x * f.y);
    }
}
kernel void resolve(uint2 p [[thread_position_in_grid]], constant Params &s [[buffer(0)]],
                    device const packed_uint3 *pixels [[buffer(4)]],
                    texture2d<half, access::write> dst [[texture(0)]]) {
    float3 source = float3(pixels[p.x + p.y * s.w]) / 32768.;
    dst.write(half4(half3(min(source, 124.)), 1.h), p);
}
constant sampler linearSampler(filter::linear, address::clamp_to_edge, coord::normalized);
float3 see(texture2d<half> img, float2 uv) { return float3(img.sample(linearSampler, uv).rgb); }
kernel void reduceLight(uint2 p [[thread_position_in_grid]], texture2d<half> src [[texture(0)]],
                        texture2d<half, access::write> dst [[texture(1)]]) {
    float2 inv = 1. / float2(dst.get_width(), dst.get_height()), uv = (float2(p) + .5) * inv;
    float3 col = 0.;
    for (int i = -1; i <= 1; i++)
        for (int j = -1; j <= 1; j++) {
            float w = (i == 0 ? .5 : .25) * (j == 0 ? .5 : .25);
            col += see(src, uv + float2(i, j) * inv * .66) * w;
        }
    dst.write(half4(half3(col), 1.h), p);
}
float3 flare(float2 p, float power, float a) {
    float2 q = turn(p, a);
    float d = length(p);
    float core = (.00019 / (.000056 + d * d) + .16 * exp(-8. * d)) * power;
    float streak = .002 / (abs(q.y) + .0018) * exp(-7. * abs(q.x)) +
                   .0014 / (abs(q.x) + .0015) * exp(-12. * abs(q.y));
    return float3(1.35, .73, .28) * (core + power * streak * .53);
}
kernel void develop(uint2 p [[thread_position_in_grid]], constant Params &s [[buffer(0)]],
                    texture2d<half> l0 [[texture(0)]], texture2d<half> l1 [[texture(1)]],
                    texture2d<half> l2 [[texture(2)]], texture2d<half> l3 [[texture(3)]],
                    texture2d<half> l4 [[texture(4)]], texture2d<half> l5 [[texture(5)]],
                    texture2d<half> l6 [[texture(6)]], device uchar4 *pixels [[buffer(5)]]) {
    float t = min(18.24f, 2.0f + s.t * (8.42f / 6.3f));
    if (s.t > 18.35)
        t = 2. + (s.t - 19.20) * (8.42 / 6.3);
    float2 uv = (float2(p) + .5) / float2(s.w, s.h), v = (uv - .5) * float2(2., -2.5);
    float3 halo = .09 * see(l1, uv) + .060 * see(l2, uv) + .06 * see(l3, uv) + .064 * see(l4, uv) +
                  .059 * see(l5, uv) + .073 * see(l6, uv);
    float3 filtered = mix(see(l0, uv), see(l1, uv), .66 * ramp(7.82, 9.03, t));
    float3 c = filtered * 1.1 + halo;
    float2 sky = v * 1.4 + float2(.041 * sin(t * .327), .04 * cos(t * .327));
    float nebula = fbm(sky + fbm(sky * 1.1));
    c += float3(.00042, .00125, .004) + ICE * .008 * pow(saturate(nebula * 1.21), 5.);
    if (t < 3.94 || t > 18.39) {
        float t0 = t > 18. ? t - 19.2 : t;
        float2 center = float2(.04 * sin(1.7 * t0) - .048 * ramp(.22, .34, t0) + .048 * ramp(.9, 1.1, t0),
                               .106 + .024 * cos(2. * t0));
        c += flare(v - center, .28 + .3 * bell(t0 - .22, .12) + 1.87 * bell(t0 - 3.49, .177), .18 * t0);
    }
    c += flare(v - float2(0., .08), 1.9 * bell(t - 4.16, .76) + .37 * bell(t - 5.26, .33),
               .32 + .43 * (t - 4.5));
    c += HONEY * .18 * bell(t - 3.595, .081) * exp(-1.6 * dot(v, v));
    c *= 1. - .34 * smoothstep(.3, 1.8, length(v));
    float3 x = c * 1.12;
    float3 mapped = saturate((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14));
    mapped = pow(mapped, float3(.47));
    float grain = (rnd(p.x + p.y * s.w + uint(t * 30.) * 973311u) - .5);
    pixels[p.x + p.y * s.w] = uchar4(uchar3(clamp(mapped * 255. + 2.8 * grain + .5, 0., 255.)), 255);
}
