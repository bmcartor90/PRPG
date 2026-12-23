using System;

// LAMPLIGHT toys in C#: ropes, the overhead line, vines, bamboo bows, lantern hooks, the river. The same lines in the same order as toys.js.
// Ropes and lines: RN nodes on springs (ropeD: how far each hangs below rest, ropeV its speed). Vines: VN points and where each was a step ago.
// Bows: one bend angle. Hooks: one swing angle; Level.hooks gives where the ring rests, and the pivot is hookLen above it.
namespace Lamplight
{
    public sealed partial class Tuning
    {
        // ropes and the line
        public double ropeSub = 6, ropeNode = 0.03, ropeDamp = 1.6, ropeDiffuse = 0.9, ropeRider = 1.3, ropeGive = 0.72, ropeWeight = 48, ropePush = 46, ropeSpring = 15.5, ropeHop = 17.6, ropeMax = 31, ropeStick = 3.6, ropeKick = 5;
        public double lineGive = 0.7, lineHop = 13.5, lineReach = 0.5, lineRun = 5.8, lineAccel = 34, lineGlide = 6;
        // vines
        public double swG = 44, swDamp = 0.16, swPump = 1.7, swCatch = 1.1, swFling = 1.14, swHop = 6.2, swReach = 0.72, swSlip = 4.5, swClimb = 3, swMax = 1.25, chainG = 34, chainDamp = 0.992, gust = 9;
        // lantern hooks
        public double hookLen = 1.5, hookG = 46, hookDamp = 0.22, hookFling = 1.16, hookHop = 8.4, hookReach = 0.95, hookMax = 1.3;
        // bamboo bows
        public double bowK = 185, bowC = 2.2, bowOwn = 1.5, bowPull = 78, bowFling = 0.86, bowCap = 17.5, bowHop = 8.5, bowMax = 1.75, bowReach = 1.0;
        // the river
        public double floatDepth = 1.02, buoyancy = 30, waterDrag = 0.75, swim = 3.4, swimAccel = 22, waterJump = 11.5, waterMax = 20, waterWait = 0.85;
    }

    public static partial class Sim
    {
        const int RN = MAX.RN, VN = MAX.VN, NP = 12;
        const double GRIP = 0.94;                                   // how far up the bow she holds it

        // ---- shapes the drawing may read too
        static double LineRest(double[] r, double x) { double u = Clamp((x - r[0]) / (r[2] - r[0]), 0, 1); return r[1] + (r[3] - r[1]) * u + r[4] * 4 * u * (1 - u); }
        static double NodeAt(double[] r, double x) => Clamp((x - r[0]) / (r[2] - r[0]) * (RN - 1), 0, RN - 1.001);
        static double NodeLerp(double[] A, int k, double[] r, double x) { double q = NodeAt(r, x); int i = (int)Math.Floor(q); double f = q - i; return A[k * RN + i] * (1 - f) + A[k * RN + i + 1] * f; }
        public static double RopeY(State s, Level L, int k, double x) => LineRest(L.ropes[k], x) + NodeLerp(s.ropeD, k, L.ropes[k], x);
        public static double LineY(State s, Level L, int k, double x) => LineRest(L.lines[k], x) + NodeLerp(s.lineD, k, L.lines[k], x);
        static double BowAng(double[] b, double th, double u) => b[3] + th * u * Math.Sqrt(Math.Sqrt(u)) * 1.35;
        public static double BowX(double[] b, double th, double u) { double x = b[0]; double n = NP * u; for (int i = 0; i < n; i++) { double w = Math.Min(1, n - i); x += DMath.Sin(BowAng(b, th, (i + 0.5 * w) / NP)) * b[2] / NP * w; } return x; }
        public static double BowY(double[] b, double th, double u) { double y = b[1]; double n = NP * u; for (int i = 0; i < n; i++) { double w = Math.Min(1, n - i); y -= DMath.Cos(BowAng(b, th, (i + 0.5 * w) / NP)) * b[2] / NP * w; } return y; }
        public static double HookX(State s, Level L, Tuning T, int i) => L.hooks[i][0] + DMath.Sin(s.hookTh[i]) * T.hookLen;
        public static double HookY(State s, Level L, Tuning T, int i) => L.hooks[i][1] - T.hookLen + DMath.Cos(s.hookTh[i]) * T.hookLen;

        // ---- hands
        // Pulled back against the way she came, then jump: a sling. The throw is aimed the way she came, whatever she still holds.
        static double BowPush(State s, in Input I) => s.aim != 0 ? s.aim : I.x;
        /// <summary>For a cut while hanging by two hands: frees the sword hand, the other keeps the hold.</summary>
        public static void ToysOpen(State s) { if (s.twoHands) { s.hands[s.swordHand] = 0; s.twoHands = false; } }
        static void Hold(State s, int n) { if (n == 2) Grip(s, 2); else { if (s.twoHands) ToysOpen(s); Grip(s, 1); } }
        static int Wants(State s) => HandOf(s, 1) >= 0 ? 1 : 2;     // with the sword out she holds on by one hand
        static bool FreeToCatch(State s, int id) => !(s.cool > 0 && s.coolId == id);
        static void Leave(State s, int id, double t) { s.cool = t; s.coolId = id; s.load = 0; s.armed = false; }
        static void ComPlace(State s, Tuning T) { s.x = s.hx + DMath.Sin(s.bodyA) * T.com; s.y = s.hy + DMath.Cos(s.bodyA) * T.com + 0.75; }
        static void Second(State s, double dx, double dy) { s.hx2 = s.hx + dx; s.hy2 = s.hy + dy; }
        static void BodySwing(State s, Tuning T, double ax, double ay, double damp)
        {
            double g = Math.Max(12, T.swG - ay); s.bodyW += ((-g * DMath.Sin(s.bodyA) - ax * DMath.Cos(s.bodyA)) / 1.25 - s.bodyW * damp) * DT; s.bodyA += s.bodyW * DT;
            if (s.bodyA > 1.15) { s.bodyA = 1.15; s.bodyW = 0; }
            if (s.bodyA < -1.15) { s.bodyA = -1.15; s.bodyW = 0; }
        }

        static void ToysInit(State s, Level L)
        {
            for (int v = 0; v < L.vines.Length; v++) for (int i = 0; i < VN; i++) { int k = v * VN + i; var V = L.vines[v]; s.vineX[k] = s.vinePX[k] = V[0]; s.vineY[k] = s.vinePY[k] = V[1] + V[2] * i / (VN - 1); }
        }

        // ---- the world moves, whoever is on it
        static void StepSpan(State s, Tuning T, double[] r, int k, double[] D, double[] V, double give, bool on, double q, double F)
        {
            double h = DT / T.ropeSub, len = r[2] - r[0], kk = T.ropeWeight * len / (4 * give) / (len / (RN - 1)), m = T.ropeNode; int o = k * RN, qi = (int)Math.Floor(q); double qf = q - qi;
            for (int c = 0; c < T.ropeSub; c++)
            {
                for (int i = 1; i < RN - 1; i++)
                {
                    double w = on ? (i == qi ? 1 - qf : i == qi + 1 ? qf : 0) : 0;
                    V[o + i] += (kk * (D[o + i - 1] - 2 * D[o + i] + D[o + i + 1]) + F * w - V[o + i] * (m * T.ropeDamp + w * T.ropeRider) + T.ropeDiffuse * m * 15 * (V[o + i - 1] - 2 * V[o + i] + V[o + i + 1])) / (m + w) * h;
                }
                for (int i = 1; i < RN - 1; i++) D[o + i] += V[o + i] * h;
            }
        }
        static void PushSpan(double[] V, int k, double[] r, double x, double v)
        {
            double q = NodeAt(r, x); int i = (int)Math.Floor(q), o = k * RN; double f = q - i;
            if (i > 0) V[o + i] += (v - V[o + i]) * (0.35 + 0.65 * (1 - f));
            if (i + 1 < RN - 1) V[o + i + 1] += (v - V[o + i + 1]) * (0.35 + 0.65 * f);
        }
        static void StepVine(State s, Tuning T, Level L, int v, bool on)
        {
            var V = L.vines[v]; int o = v * VN; double seg = V[2] / (VN - 1), h = on ? s.R / seg : -1; int hi = (int)Math.Floor(h); double hf = h - hi; double[] X = s.vineX, Y = s.vineY, PX = s.vinePX, PY = s.vinePY;
            for (int i = 1; i < VN; i++)
            {
                int k = o + i; double ax = DMath.Sin(s.n * 0.013 + V[0] + i * 0.3) * 0.5, dx = X[k] - s.x, dy = Y[k] - (s.y - 0.8), d2 = dx * dx + dy * dy; if (!on && d2 < 1.7) ax += s.vx * T.gust * (1 - d2 / 1.7);
                double x = X[k], y = Y[k]; X[k] += (x - PX[k]) * T.chainDamp + ax * DT * DT; Y[k] += (y - PY[k]) * T.chainDamp + T.chainG * DT * DT; PX[k] = x; PY[k] = y;
            }
            for (int c = 0; c < 14; c++)
            {
                X[o] = V[0]; Y[o] = V[1];
                if (on && hi + 1 < VN)
                {
                    int a = o + hi, b = a + 1; double ex = s.hx - (X[a] * (1 - hf) + X[b] * hf), ey = s.hy - (Y[a] * (1 - hf) + Y[b] * hf), w = (1 - hf) * (1 - hf) + hf * hf;
                    X[a] += ex * (1 - hf) / w; Y[a] += ey * (1 - hf) / w; X[b] += ex * hf / w; Y[b] += ey * hf / w;
                }
                for (int i = 0; i < VN - 1; i++)
                {
                    int a = o + i, b = a + 1; double dx = X[b] - X[a], dy = Y[b] - Y[a], d = Math.Sqrt(dx * dx + dy * dy) + 1e-9, e = (d - seg) / d, wa = i == 0 ? 0 : 0.5, wb = 1 - wa;
                    X[a] += dx * e * wa; Y[a] += dy * e * wa; X[b] -= dx * e * wb; Y[b] -= dy * e * wb;
                }
            }
            if (!on) s.vineTh[v] = DMath.Atan2(X[o + VN - 1] - V[0], Y[o + VN - 1] - V[1]);
        }
        static double BowJX(double[] b, double th) => (BowX(b, th + 0.01, GRIP) - BowX(b, th - 0.01, GRIP)) / 0.02;
        static double BowJY(double[] b, double th) => (BowY(b, th + 0.01, GRIP) - BowY(b, th - 0.01, GRIP)) / 0.02;

        static void ToysStep(State s, in Input I, Tuning T, Level L)
        {
            double weight = T.ropeWeight + (I.y > 0 ? T.ropePush : 0);
            for (int k = 0; k < L.ropes.Length; k++) { bool on = s.st == ST.ROPE && s.obj == k; StepSpan(s, T, L.ropes[k], k, s.ropeD, s.ropeV, T.ropeGive, on, on ? NodeAt(L.ropes[k], s.x) : 0, weight); }
            for (int k = 0; k < L.lines.Length; k++) { bool on = s.st == ST.LINE && s.obj == k; StepSpan(s, T, L.lines[k], k, s.lineD, s.lineV, T.lineGive, on, on ? NodeAt(L.lines[k], s.x) : 0, weight); }
            for (int v = 0; v < L.vines.Length; v++) if (!(s.st == ST.VINE && s.obj == v)) StepVine(s, T, L, v, false);
            for (int i = 0; i < L.hooks.Length; i++) if (!(s.st == ST.HOOK && s.obj == i))
                {
                    s.hookOm[i] += (-24 * DMath.Sin(s.hookTh[i]) - s.hookOm[i] * 0.8) * DT; double dx = HookX(s, L, T, i) - s.x, dy = HookY(s, L, T, i) + 0.3 - (s.y - 0.8);
                    if (dx * dx + dy * dy < 1.2) s.hookOm[i] += s.vx * 1.6 * DT;
                    s.hookTh[i] += s.hookOm[i] * DT;
                }
            for (int p = 0; p < L.bows.Length; p++)
            {
                var b = L.bows[p]; double th = s.bowTh[p], J = 0, f = 0; bool on = s.st == ST.BOW && s.obj == p;
                if (on) { double jx = BowJX(b, th), jy = BowJY(b, th); J = jx * jx + jy * jy; f = jx * BowPush(s, I) * T.bowPull + jy * (T.ropeWeight * 0.6 + (I.y > 0 ? T.ropePush : 0)); }
                double lim = T.bowMax * 0.8, soft = Math.Abs(th) > lim ? -(th - Sgn(th) * lim) * T.bowK * 4 : 0; s.bowOm[p] += (f - T.bowK * th + soft - T.bowC * s.bowOm[p] * (on ? 2 : 1)) / (T.bowOwn + J) * DT; s.bowTh[p] += s.bowOm[p] * DT;
                if (Math.Abs(s.bowTh[p]) > T.bowMax) { s.bowTh[p] = Sgn(s.bowTh[p]) * T.bowMax; s.bowOm[p] = 0; }
                if (!on) { double dx = BowX(b, s.bowTh[p], 0.6) - s.x, dy = BowY(b, s.bowTh[p], 0.6) - (s.y - 0.8); if (dx * dx + dy * dy < 1.4) s.bowOm[p] += s.vx * 0.9 * DT; }
            }
        }

        // ---- catching hold. Runs in the air and during a burst, before she moves
        static void SpeedIn(State s, Tuning T) { if (s.st == ST.BURST) { s.vx = s.bdx * s.burstV * T.burstKeep; s.vy = s.bdy * s.burstV * T.burstKeep; } }
        static void Take(State s, Tuning T, int mode, int k, int id, int n, double x, double y) { Go(s, mode); s.obj = k; Hold(s, n); s.armed = false; s.load = 0; s.blockT = 0; s.atk = 0; s.dist = 0; Touch(s, T, id); Emit(s, EV.CATCH, x, y, 1); }

        static bool ToysCatch(State s, in Input I, Tuning T, Level L)
        {
            double ny = s.y + s.vy * DT, hx = s.x + s.face * 0.2, hy = s.y - T.hand;
            if (s.vy >= 0) for (int k = 0; k < L.ropes.Length; k++)
                {
                    var r = L.ropes[k]; if (s.x < r[0] || s.x > r[2] || !FreeToCatch(s, ID.ROPE + k)) continue;
                    double y = RopeY(s, L, k, s.x);
                    if (s.y <= y + 0.12 && ny >= y - 0.02)
                    {
                        SpeedIn(s, T); double v = s.vy; s.y = y; Go(s, ST.ROPE); s.obj = k; s.armed = s.jbuf > 0; s.load = 0; PushSpan(s.ropeV, k, r, s.x, v * 0.9); s.vy = v * 0.9; Touch(s, T, ID.ROPE + k); Emit(s, EV.LAND, s.x, y, v / 20); return true;
                    }
                }
            if (I.y > 0 && s.st == ST.AIR) return false;            // Down held: she is falling on purpose
            for (int i = 0; i < L.hooks.Length; i++)
            {
                if (!FreeToCatch(s, ID.HOOK + i)) continue;
                double X = HookX(s, L, T, i), Y = HookY(s, L, T, i), dx = X - hx, dy = Y - hy; if (dx * dx + dy * dy > T.hookReach * T.hookReach) continue;
                double th = Clamp(s.hookTh[i], -T.hookMax, T.hookMax), R = T.hookLen + T.com, px = X + DMath.Sin(th) * T.com, py = Y + DMath.Cos(th) * T.com + 0.75; if (Blocked(s, L, T, px, py)) continue;
                SpeedIn(s, T); s.th = th; s.R = T.hookLen; s.om = Clamp((s.vx * DMath.Cos(th) - s.vy * DMath.Sin(th) * 0.6) / R * 1.1, -6.5, 6.5); s.hx = X; s.hy = Y; s.bodyA = th; s.bodyW = 0; s.x = px; s.y = py; Second(s, 0, 0); Take(s, T, ST.HOOK, i, ID.HOOK + i, 1, X, Y); return true;
            }
            for (int v = 0; v < L.vines.Length; v++)
            {
                if (!FreeToCatch(s, ID.VINE + v)) continue;
                var V = L.vines[v]; int o = v * VN, best = -1; double bd = T.swReach * T.swReach;
                for (int i = 4; i < VN; i++) { double dx = s.vineX[o + i] - hx, dy = s.vineY[o + i] - hy, d = dx * dx + dy * dy; if (d < bd) { bd = d; best = i; } }
                if (best < 0) continue;
                double th = Clamp(DMath.Atan2(s.vineX[o + best] - V[0], Math.Max(0.1, s.vineY[o + best] - V[1])), -T.swMax, T.swMax), sn = DMath.Sin(th), c = DMath.Cos(th), R = Clamp(V[2] * best / (VN - 1), V[2] * 0.35, V[2] * 0.93);
                for (int q = 0; q < 4 && Blocked(s, L, T, V[0] + sn * (R + T.com), V[1] + c * (R + T.com) + 0.75); q++) R -= 0.35;      // no room to hang there: a little higher, or not at all
                if (R < 1 || Blocked(s, L, T, V[0] + sn * (R + T.com), V[1] + c * (R + T.com) + 0.75)) continue;
                SpeedIn(s, T); s.R = R; s.th = th; s.om = Clamp((s.vx * c - s.vy * sn) / (R + T.com) * T.swCatch, -4.2, 4.2); s.bodyA = th; s.bodyW = 0; s.hx = V[0] + sn * R; s.hy = V[1] + c * R; Second(s, sn * 0.13, c * 0.13); ComPlace(s, T); Take(s, T, ST.VINE, v, ID.VINE + v, Wants(s), s.hx, s.hy); return true;
            }
            for (int p = 0; p < L.bows.Length; p++)
            {
                if (!FreeToCatch(s, ID.BOW + p)) continue;
                var b = L.bows[p]; double th = s.bowTh[p]; bool ok = false;
                for (double u = 0.6; u < 1.01; u += 0.1) { double dx = BowX(b, th, u) - hx, dy = BowY(b, th, u) - hy; if (dx * dx + dy * dy < T.bowReach * T.bowReach) ok = true; }
                if (!ok) continue;
                double X = BowX(b, th, GRIP), Y = BowY(b, th, GRIP); if (Blocked(s, L, T, X, Y + T.com + 0.75)) continue;
                SpeedIn(s, T); double jx = BowJX(b, th), jy = BowJY(b, th); int came = Sgn(s.vx); s.cameIn = came != 0 ? came : s.face; s.aim = 0; s.bowOm[p] = (s.vx * jx + s.vy * jy * 0.5) / (jx * jx + jy * jy + T.bowOwn); s.hx = X; s.hy = Y; s.hvx = s.vx * 0.5; s.hvy = 0;
                s.bodyA = Clamp(-s.vx * 0.02, -0.4, 0.4); s.bodyW = s.vx * 0.12; Second(s, 0, 0.15); ComPlace(s, T); Take(s, T, ST.BOW, p, ID.BOW + p, Wants(s), X, Y); return true;
            }
            for (int k = 0; k < L.lines.Length; k++)
            {
                var r = L.lines[k]; if (!FreeToCatch(s, ID.LINE + k) || s.x < r[0] + 0.35 || s.x > r[2] - 0.35 || s.vy < -9) continue;
                double y = LineY(s, L, k, s.x), d = hy - y; if (d < -T.lineReach || d > T.lineReach + Math.Max(0, s.vy * DT) || Blocked(s, L, T, s.x, y + T.com + 0.75)) continue;
                SpeedIn(s, T); s.hx = s.x; s.hy = y; s.hvx = s.vx; s.hvy = s.vy; PushSpan(s.lineV, k, r, s.x, s.vy * 0.85); s.bodyA = Clamp(-s.vx * 0.03, -0.5, 0.5); s.bodyW = Clamp(s.vx * 0.35, -4, 4); Second(s, s.face * 0.2, 0); ComPlace(s, T); Take(s, T, ST.LINE, k, ID.LINE + k, Wants(s), s.x, y); return true;
            }
            return false;
        }

        // ---- on a rope
        static void WalkX(State s, Tuning T, Level L)                // sideways on a rope, stopped by boxes, stepping onto low edges
        {
            double nx = s.x + s.vx * DT; int i = BoxHit(s, L, nx, s.y - 0.02, T.half, T.tall - 0.04); if (i < 0) { s.dist += (nx - s.x) * s.face; s.x = nx; return; }
            var b = L.boxes[i]; if (s.y - b[1] < 0.55 && s.y > b[1] && BoxHit(s, L, nx, b[1] - 0.01, T.half, T.tall) < 0) { s.y = b[1]; s.x = nx; Go(s, ST.GROUND); return; }
            s.x = s.x < (b[0] + b[2]) / 2 ? b[0] - T.half - 1e-4 : b[2] + T.half + 1e-4; s.vx = 0;
        }
        static void RopeMode(State s, in Input I, Tuning T, Level L)
        {
            int k = s.obj, dir = I.x; var r = L.ropes[k]; double old = s.vy, c = Cap(s, T); if (dir != 0) s.face = dir;
            if (dir != 0 && dir * s.vx > c) s.vx = Toward(s.vx, dir * c, T.overDrag * DT); else s.vx = Toward(s.vx, dir * c, (dir != 0 && dir * s.vx >= 0 ? T.accel : T.brake) * DT);
            WalkX(s, T, L); if (s.st != ST.ROPE) return;
            if (s.x < r[0] || s.x > r[2]) { s.vy = 0; Leave(s, ID.ROPE + k, 0.05); ToAir(s); s.coy = T.coyote; return; }
            double y = RopeY(s, L, k, s.x), v = NodeLerp(s.ropeV, k, r, s.x), rest = LineRest(r, s.x); s.slope = (RopeY(s, L, k, s.x + 0.15) - RopeY(s, L, k, s.x - 0.15)) / 0.3; s.load = Clamp((y - rest) / 2, 0, 1);
            int w = BoxHit(s, L, s.x, y, T.half, T.tall);
            if (w >= 0) { var b = L.boxes[w]; if (y - b[1] < 0.55 && BoxHit(s, L, s.x, b[1] - 0.01, T.half, T.tall) < 0) { s.y = b[1]; s.vy = 0; Go(s, ST.GROUND); return; } s.x = s.x < (b[0] + b[2]) / 2 ? b[0] - T.half - 1e-4 : b[2] + T.half + 1e-4; s.vx = 0; }
            s.y = y; s.vy = v; if (s.jbuf > 0) s.armed = true;
            // pressed while it sinks: the jump waits for the push. Pressed on the way up, or standing: it goes now.
            if (s.armed && (v < -4 ? y - rest < T.ropeGive * 1.15 : v <= 1.5 && s.load < 0.55)) { ThrowUp(s, T, s.ropeV, k, r, ID.ROPE + k, T.ropeHop); return; }
            if (v > old + T.ropeWeight * DT * 1.05 && old < -T.ropeStick) { s.vy = old; double x = s.vx; Leave(s, ID.ROPE + k, 0.1); ToAir(s); s.vx = x; s.cut = false; Emit(s, EV.FLING, s.x, s.y, -old / 20); }
        }
        static void ThrowUp(State s, Tuning T, double[] V, int k, double[] r, int id, double hop)
        {
            double back = Math.Max(0, -s.vy), v = Math.Min(T.ropeMax, back * 1.04 + (back > 4 ? T.ropeSpring : hop)); PushSpan(V, k, r, s.x, T.ropeKick); Leave(s, id, 0.3);
            s.jbuf = 0; s.vy = -v; s.burst = 1; ToAir(s); s.cut = back < 4; Emit(s, back > 4 ? EV.FLING | EV.BOUNCE : EV.JUMP, s.x, s.y, v / 20);
        }

        // ---- the overhead line
        static void LineMode(State s, in Input I, Tuning T, Level L)
        {
            int k = s.obj, dir = I.x; var r = L.lines[k]; double ov = s.vx; if (dir != 0) { s.face = dir; if (!s.twoHands && s.atk == 0 && s.stT > 0.05) Hold(s, 2); }      // hand over hand needs both hands
            double run = s.twoHands ? dir * T.lineRun : 0; if (dir != 0 && dir * s.vx > T.lineRun) s.vx = Toward(s.vx, run, T.lineGlide * DT); else s.vx = Toward(s.vx, run, T.lineAccel * DT);
            double nx = Clamp(s.x + s.vx * DT, r[0] + 0.35, r[2] - 0.35); if (nx != s.x + s.vx * DT) s.vx = 0;
            double y = LineY(s, L, k, nx); if (Blocked(s, L, T, nx, y + T.com + 0.75)) { s.vx = 0; } else { s.dist += (nx - s.x) * s.face; s.x = nx; }
            double yy = LineY(s, L, k, s.x), v = NodeLerp(s.lineV, k, r, s.x), ax = (s.vx - ov) / DT, x = s.x; BodySwing(s, T, ax * 0.6, Clamp((v - s.hvy) / DT, -40, 30), 2.4);
            s.hx = x; s.hy = yy; s.hvy = v; s.hvx = s.vx; s.vy = v; s.x = x; s.y = yy + DMath.Cos(s.bodyA) * T.com + 0.75; Second(s, s.face * 0.2, 0); s.load = Clamp((yy - LineRest(r, x)) / 2, 0, 1); s.slope = (LineY(s, L, k, x + 0.3) - LineY(s, L, k, x - 0.3)) / 0.6;
            if (s.jbuf > 0) s.armed = true;
            if (s.armed && s.stT > 0.08 && (v < -4 ? yy - LineRest(r, x) < T.lineGive * 1.15 : v <= 1.5 && s.load < 0.55)) { s.vx += dir * 2.4; if (Math.Abs(s.vx) > 1) s.face = Sgn(s.vx); ThrowUp(s, T, s.lineV, k, r, ID.LINE + k, T.lineHop); return; }
        }

        // ---- swinging: vines and lantern hooks. The last free pose is always kept, so nothing can wedge her
        static void Swing(State s, in Input I, Tuning T, Level L, double px, double py, double g, double damp, double max, double lagK)
        {
            double len = s.R + T.com, oth = s.th, oa = s.bodyA, ohx = s.hx, ohy = s.hy, ox = s.x, oy = s.y;
            if (I.x != 0) { s.om += I.x * T.swPump * (s.om * I.x >= 0 ? 1 : 0.8) * DT * (Math.Abs(s.th) < 0.3 ? 1 + 4 * DMath.Exp(-Math.Abs(s.om) * 3) : Math.Min(1, Math.Abs(s.om) * 1.5)); if (s.atk == 0) s.face = I.x; }
            s.om += (-g / len * DMath.Sin(s.th) - s.om * damp) * DT; s.th += s.om * DT; if (Math.Abs(s.th) > max) { s.th = Sgn(s.th) * max; s.om *= -0.2; }
            s.bodyA += (s.th + Clamp(s.om * lagK, -0.32, 0.32) - s.bodyA) * 0.3; s.hx = px + DMath.Sin(s.th) * s.R; s.hy = py + DMath.Cos(s.th) * s.R; ComPlace(s, T);
            if (Blocked(s, L, T, s.x, s.y)) { s.th = oth; s.om *= -0.35; s.bodyA = oa; s.hx = ohx; s.hy = ohy; s.x = ox; s.y = oy; s.blockT += DT; } else s.blockT = Math.Max(0, s.blockT - DT * 0.5);
            double v = s.om * len; s.vx = v * DMath.Cos(s.th); s.vy = -v * DMath.Sin(s.th); s.load = Clamp(Math.Abs(s.th), 0, 1);
        }
        // pressed too early, while she swings back: it waits for the forward swing she is steering to
        static bool LetGo(State s, in Input I, Tuning T, int id, double k, double hop, double min)
        {
            if (s.jbuf > 0 && s.stT > 0.08) s.armed = true;
            if (s.blockT > 0.35) { Leave(s, id, 0.7); ToAir(s); s.vx = 0; s.vy = 1; return true; }
            if (!s.armed || (I.x != 0 && I.x * s.om < 0 && s.stT < 1.2 && Math.Abs(s.om) > 0.3 && s.blockT == 0)) return false;
            double vx = s.vx * k + I.x * 1.2, vy = Math.Min(0, s.vy * 0.75) - hop; Leave(s, id, min); s.burst = 1; Fling(s, vx, vy, T); s.em = Math.Max(s.em, Math.Sqrt(vx * vx + vy * vy) / 20); s.ex = s.hx; s.ey = s.hy; return true;
        }
        static void VineMode(State s, in Input I, Tuning T, Level L)
        {
            int v = s.obj; var V = L.vines[v];
            if (I.y != 0) { double R = Clamp(s.R + (I.y > 0 ? T.swSlip : -T.swClimb) * DT, 1.2, V[2] * 0.93), sn = DMath.Sin(s.th), c = DMath.Cos(s.th); if (!Blocked(s, L, T, V[0] + sn * R + DMath.Sin(s.bodyA) * T.com, V[1] + c * R + DMath.Cos(s.bodyA) * T.com + 0.75)) s.R = R; }
            Swing(s, I, T, L, V[0], V[1], T.swG, T.swDamp, T.swMax, 0.13); Second(s, DMath.Sin(s.th) * 0.13, DMath.Cos(s.th) * 0.13); s.vineTh[v] = s.th; s.vineOm[v] = s.om; StepVine(s, T, L, v, true); LetGo(s, I, T, ID.VINE + v, T.swFling, T.swHop, 0.6);
        }
        static void HookMode(State s, in Input I, Tuning T, Level L)
        {
            int i = s.obj; var H = L.hooks[i]; Swing(s, I, T, L, H[0], H[1] - T.hookLen, T.hookG, T.hookDamp, T.hookMax, 0.07); Second(s, 0, 0); s.hookTh[i] = s.th; s.hookOm[i] = s.om;
            if (LetGo(s, I, T, ID.HOOK + i, T.hookFling, T.hookHop, 0.6)) { s.hookOm[i] *= -0.4; return; }
            if (I.y > 0 && s.stT > 0.2) { Leave(s, ID.HOOK + i, 0.5); ToAir(s); }
        }

        // ---- the bamboo bow
        static void BowMode(State s, in Input I, Tuning T, Level L)
        {
            int p = s.obj; var b = L.bows[p]; double th = s.bowTh[p], X = BowX(b, th, GRIP), Y = BowY(b, th, GRIP), vx = (X - s.hx) / DT, vy = (Y - s.hy) / DT, ox = s.x, oy = s.y; BodySwing(s, T, Clamp((vx - s.hvx) / DT, -90, 90) * 0.55, Clamp((vy - s.hvy) / DT, -60, 30), 3);
            s.hx = X; s.hy = Y; s.hvx = vx; s.hvy = vy; s.vx = vx; s.vy = vy; s.load = Clamp(Math.Abs(th) / 1.3, 0, 1); ComPlace(s, T); double ux = X - BowX(b, th, 0.85), uy = Y - BowY(b, th, 0.85), d = Math.Sqrt(ux * ux + uy * uy) + 1e-9; Second(s, -ux / d * 0.13, -uy / d * 0.13);
            if (Blocked(s, L, T, s.x, s.y))
            {
                s.bowOm[p] *= -0.3; s.bodyA *= 0.5; s.bodyW = 0; s.bowTh[p] += Sgn(b[3] - th) * 0.03;
                if (Blocked(s, L, T, ox, oy)) { Leave(s, ID.BOW + p, 0.6); ToAir(s); s.vx = 0; s.vy = 0; return; }
                s.x = ox; s.y = oy;
            }
            if (I.x != 0 && s.atk == 0) s.face = Math.Abs(vx) > 3 ? Sgn(vx) : -I.x;      // pulling back she faces where it will throw her
            if (s.jbuf > 0) { if (!s.armed && I.x == -s.cameIn && th * s.cameIn < -0.3) s.aim = s.cameIn; s.armed = true; }
            if (s.armed && s.stT > 0.1)
            {
                double w = s.aim != 0 ? s.aim : I.x != 0 ? I.x : Sgn(vx) != 0 ? Sgn(vx) : 1;
                if ((th * w > -0.32 && vx * w > 5) || (Math.Abs(th) < 0.35 && Math.Abs(vx) < 3) || s.stT > 1.6)
                {
                    double fx = Clamp(vx * T.bowFling + w * 1.5, -T.bowCap, T.bowCap), fy = Math.Max(-19, Math.Min(0, vy) - T.bowHop - Math.Abs(fx) * 0.2); Leave(s, ID.BOW + p, 0.6); s.burst = 1; Fling(s, fx, fy, T); s.em = 1.2; s.ex = X; s.ey = Y;
                }
            }
        }

        // ---- the river: another spring
        static void RiverMode(State s, in Input I, Tuning T, Level L)
        {
            var W = L.water[s.obj]; double depth = s.y - W[2]; int dir = I.x, wall = 0; if (dir != 0) s.face = dir;
            s.vx = Toward(s.vx, dir * T.swim, T.swimAccel * DT); s.vy += (Clamp(-T.buoyancy * (depth - T.floatDepth), -110, 26) + (I.y > 0 ? 34 : 0) - s.vy * T.waterDrag * (s.vy < 0 && depth < 1.6 && !s.armed ? 3 : 1)) * DT;
            double nx = s.x + s.vx * DT; if (BoxHit(s, L, nx, s.y - 0.02, T.half, T.tall - 0.04) < 0 && nx > L.bounds[0] + 0.5 && nx < L.bounds[2] - 0.5) { s.dist += (nx - s.x) * s.face; s.x = nx; } else { wall = Sgn(s.vx); s.vx = 0; }
            double oy = s.y; s.y = Math.Min(s.y + s.vy * DT, FloorAt(L, s.x)); if (BoxHit(s, L, s.x, s.y, T.half, T.tall) >= 0) { s.y = oy; s.vy = 0; } else if (s.y > oy + s.vy * DT + 1e-9 || s.y == FloorAt(L, s.x)) s.vy = Math.Min(0, s.vy);
            if (s.jbuf > 0) s.armed = true;
            double now = s.y - W[2]; s.load = Clamp((now - T.floatDepth) / 3, 0, 1);
            if (s.x < W[0] || s.x > W[1]) { ToAir(s); return; }
            if (s.armed && s.stT > T.waterWait && now < T.floatDepth + 0.35 && s.vy < 2.5)
            {
                double v = Math.Min(T.waterMax, Math.Max(0, -s.vy) + T.waterJump); s.jbuf = 0; s.armed = false; s.vy = -v; ToAir(s); s.cut = false; if (wall != 0) { s.wallC = 0.3; s.wd = wall; }
                Emit(s, EV.BOUNCE | EV.SPLASH, s.x, W[2], v / 20); return;
            }
            if (now < 0.35 && s.vy < 0) { ToAir(s); s.cut = false; }
        }

        static void ToysMode(State s, in Input I, Tuning T, Level L)
        {
            switch (s.st)
            {
                case ST.ROPE: RopeMode(s, I, T, L); break;
                case ST.LINE: LineMode(s, I, T, L); break;
                case ST.VINE: VineMode(s, I, T, L); break;
                case ST.HOOK: HookMode(s, I, T, L); break;
                case ST.BOW: BowMode(s, I, T, L); break;
                case ST.WATER: RiverMode(s, I, T, L); break;
                default: ToAir(s); break;
            }
        }
    }
}
