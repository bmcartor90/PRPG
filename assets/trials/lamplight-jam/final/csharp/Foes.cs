using System;

// LAMPLIGHT foes in C#: the assassin vine, the bramble hog, the bramble heart; sword, stab, guard, bash, and being hit.
// The same lines in the same order as foes.js. A monster that has spent its attack is open: it can be swung on, cut or bounced on.
// Level.foes rows: vine [1, root x, root y, rest length, 1 down or -1 up]; hog [2, x, ground y, x from, x to]; heart [3, x, y, 0, 0].
namespace Lamplight
{
    /// <summary>Vine states, in State.fk.</summary>
    public static class VK { public const int IDLE = 0, TELL = 1, LUNGE = 2, STUCK = 3, BACK = 4, CUT = 5, HELD = 6; }
    /// <summary>Hog states.</summary>
    public static class HK { public const int WALK = 0, TELL = 1, CHARGE = 2, SKID = 3, FLIP = 4, DEAD = 5; }
    /// <summary>Heart states.</summary>
    public static class BK { public const int SHELL = 0, TELL = 1, LASH = 2, REEL = 3, DEAD = 4; }

    public sealed partial class Tuning
    {
        // AGILITY: the sword as movement
        public double cutWind = 0.04, cutEnd = 0.17, cutTime = 0.28, cutReach = 1.75, lungeV = 12.6, lungeAdd = 1.6, lungeWait = 0.40, hitV = 13.2, hitAdd = 2.4, killAdd = 6.5, hitLift = 7.5, stabV = 20, stabBounce = 17.6, bellyBounce = 19.5;
        // BODY: what she can take and give
        public double knockX = 7, knockY = 9.5, knockLock = 0.22, hurtShow = 0.35, mercy = 1.0, hurtHeat = 2, downTime = 0.5, shove = 8, foeSwingG = 46, foePump = 1.6, foeFlingX = 1.18, foeFlingY = 8;
        // MIND: how early a tell shows, how wide a parry is
        public double foeVineTell = 0.50, hogTell = 0.50, heartTell = 0.55, parryTime = 0.20;
        // the monsters
        public double foeVineSee = 10, foeVineLead = 0.42, foeVineLock = 0.14, foeVineV = 38, foeVineReach = 8.4, foeVineStuck = 1.25, foeVineStun = 2.0, foeVineBack = 0.7, foeVineHead = 0.42, foeVineGrab = 0.72;
        public double hogWalk = 1.6, hogSee = 8.5, hogRun = 9.8, hogTime = 1.0, hogSkid = 0.55, hogFlip = 2.4, hogW = 0.85, hogH = 1.05;
        // heartBear: hits it takes before it lashes out. heartWall: its briars close the way this far past its middle
        public double heartHp = Sim.HeartHp, heartR = 1.05, heartLash = 0.34, heartLashR = 3.0, heartReel = 1.4, heartBear = 3, heartWall = 0.35, heartWallV = 8;
    }

    public static partial class Sim
    {
        /// <summary>FoesInit has no Tuning, so the heart's starting hits live here. Tuning.heartHp takes its value from it.</summary>
        public const double HeartHp = 10;

        static void FoesInit(State s, Level L) { for (int i = 0; i < L.foes.Length; i++) ResetFoe(s, L, i, true); }
        static void ResetFoe(State s, Level L, int i, bool full)
        {
            var f = L.foes[i]; int k = (int)f[0]; s.fk[i] = 0; s.ft[i] = 0; s.fvx[i] = 0; s.fvy[i] = 0; s.fd[i] = -1; s.fax[i] = 0; s.fay[i] = 0; s.flen[i] = 0; s.fx[i] = f[1]; s.fy[i] = f[2];
            if (k == 1) { s.fy[i] = f[2] + f[3] * f[4]; s.flen[i] = f[3]; }
            if (full || k != 3) s.fhp[i] = k == 3 ? HeartHp : 1;
        }
        static void Mode(State s, int i, int k) { s.fk[i] = k; s.ft[i] = 0; }
        static int Or(int a, int b) => a != 0 ? a : b;                     // JavaScript's a || b

        // ---- being hit
        /// <summary>from: the side she is thrown to. False when she could not be hit.</summary>
        static bool Hurt(State s, Tuning T, Level L, int from)
        {
            if (s.inv > 0 || s.st == ST.BURST || s.st == ST.DOWNED || s.st == ST.WIN || s.st == ST.VAULT || s.done) return false;
            bool down = s.heat <= 0 && T.ruleHeat != 0; s.inv = T.mercy; s.hurtT = T.hurtShow; s.atk = 0; s.atkHits = 0; s.turnT = 0; s.low = false; s.cut = false; s.coy = 0; s.wallC = 0; s.hits++; s.stop = 5;
            LetGo(s); Gain(s, T, -T.hurtHeat); s.combo = 0;
            if (down) { Go(s, ST.DOWNED); s.leafOn = -1; s.falls++; } else { ToAir(s); s.@lock = T.knockLock; }
            s.vx = from * T.knockX; s.vy = -T.knockY; s.y -= 0.03; s.cool = 0.25; s.coolId = -1; Emit(s, EV.HURT, s.x, s.y - 0.9, 1); return true;
        }
        static void LetGo(State s) { if (s.st == ST.FOEVINE && s.obj >= 0 && s.fk[s.obj] == VK.HELD) { s.fk[s.obj] = VK.BACK; s.ft[s.obj] = -0.4; } }
        static bool Guards(State s, int side) => s.atk == 4 && s.face == side;   // side: where the blow comes from
        static void Reward(State s, Tuning T, int i) { Touch(s, T, ID.FOE + i); s.burst = 1; s.heatT = 0; }

        // ---- her blade
        static void FoesAct(State s, in Input I, Tuning T, Level L)
        {
            if (I.shield && s.atk > 0 && s.atk < 3 && s.atkT >= T.cutEnd) s.atk = 0;      // the shield may cut a swing's recovery short
            if (s.sbuf <= 0 || s.done) return;
            if (s.atk == 4) s.atk = 0;                                                 // a guard opens into a cut
            if (s.atk == 3 || s.atk != 0 && s.atkT < T.cutEnd + 0.02) return;
            if (s.st == ST.BURST || s.st == ST.WALL || s.st == ST.HANG || s.st == ST.WATER) return;   // the press waits in the buffer
            if (HandOf(s, 1) < 0)                                                      // the draw is the first cut
            {
                if (s.hands[0] == 3 && s.hands[1] == 3) { if (s.st != ST.FOEVINE) ToysOpen(s); else { s.hands[s.swordHand] = 0; s.twoHands = false; } }
                else if (s.hands[0] != 0 && s.hands[1] != 0) Stow(s, 2);
                if (Draw(s, 1) < 0) return;
            }
            bool feet = s.st == ST.GROUND || s.st == ST.SLIDE || s.st == ST.RIDE; s.sbuf = 0; s.atkT = 0; s.atkMask = 0; s.atkN = s.atk != 0 && s.atk < 3 ? s.atkN + 1 : 0;
            if (s.st == ST.AIR && I.y > 0) { s.atk = 3; s.vx *= 0.75; s.cut = false; Emit(s, EV.CUT, s.x, s.y - 0.4, 1); return; }
            s.atk = feet ? 1 : 2;
            if (s.st == ST.GROUND || s.st == ST.AIR)
            {
                if (I.x != 0 && I.x * s.vx > -T.turnMin) { s.face = I.x; s.turnT = 0; }
                if (s.lungeC <= 0) { s.lungeC = T.lungeWait; s.vx = s.face * Math.Min(T.maxV, Math.Max(T.lungeV, s.vx * s.face + T.lungeAdd)); if (s.st == ST.AIR && s.vy > 0) s.vy *= 0.4; }
            }
            Emit(s, EV.CUT, s.x + s.face * 0.8, s.y - 0.9, 1);
        }
        static bool SegBox(double ax, double ay, double bx, double by, double x0, double y0, double x1, double y1)
        {
            for (int k = 0; k <= 14; k++) { double u = k / 14.0, x = ax + (bx - ax) * u, y = ay + (by - ay) * u; if (x > x0 && x < x1 && y > y0 && y < y1) return true; }
            return false;
        }
        /// <summary>Everything the blade is in. True when it bit something.</summary>
        static bool Strike(State s, Tuning T, Level L, double x0, double y0, double x1, double y1, bool stab)
        {
            bool hit = false;
            for (int i = 0; i < L.foes.Length; i++)
            {
                if ((s.atkMask & (1 << i)) != 0 || s.fhp[i] <= 0) continue;
                var f = L.foes[i]; int k = (int)f[0]; double ex = s.fx[i], ey = s.fy[i], cx = ex, cy = ey; bool ok = false;
                if (k == 1)
                {
                    if (i != s.obj && SegBox(f[1], f[2], ex, ey, x0, y0, x1, y1)) { ok = true; CutVine(s, i); cy = Clamp(s.y - 1, Math.Min(f[2], ey), Math.Max(f[2], ey)); cx = f[1] + (ex - f[1]) * (Math.Abs(ey - f[2]) > 0.1 ? (cy - f[2]) / (ey - f[2]) : 1); }
                }
                else if (k == 2)
                {
                    if (ex + T.hogW > x0 && ex - T.hogW < x1 && f[2] > y0 && f[2] - T.hogH < y1)
                    {
                        cy = f[2] - 0.6;
                        if (s.fk[i] == HK.FLIP || s.fk[i] == HK.SKID || !stab && s.fd[i] == s.face) { Kill(s, i, s.face * 6); ok = true; }
                        else if (stab) { Flip(s, i, 0); ok = true; }
                        else { s.atkMask |= 1 << i; s.vx = -s.face * 6; s.stop = 3; s.inv = Math.Max(s.inv, 0.3); Emit(s, EV.CLANG, (s.x + ex) / 2, cy, 0.6); continue; }   // its brow turns a cut from the front
                    }
                }
                else if (k == 3) { if (ex + T.heartR > x0 && ex - T.heartR < x1 && ey + T.heartR > y0 && ey - T.heartR < y1) { Wound(s, T, i, 1); ok = true; cx = (s.x + ex * 2) / 3; } }
                if (!ok) continue;
                s.atkMask |= 1 << i; hit = true; s.atkHits++; s.stop = Math.Max(s.stop, 2); Reward(s, T, i); Emit(s, EV.HIT, cx, cy, 1);
                if (!stab)
                {
                    if (k == 3) { if (s.st == ST.AIR) { s.vx = -s.face * 3; s.vy = -10; } else if (s.st == ST.GROUND) s.vx = 0; s.inv = Math.Max(s.inv, 0.12); }
                    else if (s.st == ST.GROUND || s.st == ST.AIR)
                    {
                        s.vx = s.face * Math.Min(T.maxV, Math.Max(Math.Max(T.hitV, Math.Abs(s.vx)), Cap(s, T) + (s.fhp[i] <= 0 ? T.killAdd : T.hitAdd)));
                        if (s.st == ST.AIR) { s.vy = Math.Min(s.vy, -T.hitLift); s.cut = false; }
                        s.lungeC = 0;
                    }
                }
            }
            return hit;
        }
        static void CutVine(State s, int i) { s.fhp[i] = 0; Mode(s, i, VK.CUT); s.fvx[i] = s.face * 5; s.fvy[i] = -9; s.kills++; }
        static void Flip(State s, int i, int d) { if (s.fk[i] != HK.FLIP) s.ev |= EV.TURNGOLD; Mode(s, i, HK.FLIP); s.fvx[i] = d * 7; }
        static void Kill(State s, int i, double vx) { s.fhp[i] = 0; Mode(s, i, HK.DEAD); s.fvx[i] = vx; s.fvy[i] = -11; s.kills++; }
        /// <summary>The heart: every hit opens it further. It never shuts and never makes her wait.</summary>
        static void Wound(State s, Tuning T, int i, int n)
        {
            int m = s.fk[i] == BK.REEL ? n * 2 : n; s.fhp[i] = Math.Max(0, s.fhp[i] - m); s.fvx[i]++; s.stop = 5; Emit(s, EV.HEARTHIT, s.fx[i], s.fy[i], 1 - s.fhp[i] / T.heartHp);
            if (s.fhp[i] <= 0) { Mode(s, i, BK.DEAD); s.stop = 9; s.kills++; } else if (s.fk[i] == BK.SHELL && s.fvx[i] >= T.heartBear) { Mode(s, i, BK.TELL); s.fvx[i] = 0; }
        }
        static void Bounce(State s, double v, double x, double y) { LetGo(s); ToAir(s); s.vy = -v; s.cut = false; s.burst = 1; s.atk = 0; s.atkT = 0; s.inv = Math.Max(s.inv, 0.22); s.stop = Math.Max(s.stop, 3); Emit(s, EV.BOUNCE, x, y, 1); }
        static void Swing(State s, Tuning T, Level L)
        {
            if (s.lungeC > 0) s.lungeC -= DT;
            if (s.atk == 0 || s.atk == 4) return; s.atkT += DT;
            if (s.atk == 3)
            {
                if (s.st != ST.AIR) { s.atk = 0; if (s.st == ST.GROUND) s.vx *= 0.4; return; }
                s.vy = Math.Max(s.vy, T.stabV);
                if (Strike(s, T, L, s.x - 0.45, s.y - 0.6, s.x + 0.45, s.y + 0.6, true)) { int st = s.stop; Bounce(s, T.stabBounce, s.x, s.y + 0.3); s.stop = Math.Max(st, 3); }
                return;
            }
            if (s.st == ST.WALL || s.st == ST.VAULT || s.st == ST.HANG || s.st == ST.BURST || s.st == ST.WATER || s.st == ST.DOWNED) { s.atk = 0; return; }
            if (s.atkT >= T.cutWind && s.atkT < T.cutEnd) { double a = s.x - s.face * 0.25, b = s.x + s.face * T.cutReach; Strike(s, T, L, Math.Min(a, b), s.y - 1.95, Math.Max(a, b), s.y + 0.15, false); }
            if (s.atkT >= T.cutTime) { s.atk = 0; s.atkN = 0; }
        }

        // ---- the lamp-shield's burst runs into things
        static void FoesBash(State s, Tuning T, Level L) => Bash(s, T, L, 0, Or(Sgn(s.bdx), s.face));
        /// <summary>far: extra reach ahead of her, for a bash from the feet when bursts are switched off.</summary>
        static void Bash(State s, Tuning T, Level L, double far, int d)
        {
            for (int i = 0; i < L.foes.Length; i++)
            {
                if (s.fhp[i] <= 0) continue;
                var f = L.foes[i]; int k = (int)f[0]; double cy = s.y - 0.8, dx = s.fx[i] - s.x; if (far != 0 && dx * d < 0) continue;
                if (k == 1) { if ((s.fk[i] == VK.TELL || s.fk[i] == VK.LUNGE) && Math.Abs(dx) < 1.3 + far && Math.Abs(s.fy[i] - cy) < 1.4) { Stick(s, i, L, T.foeVineStun - T.foeVineStuck); Reward(s, T, i); s.stop = 3; Emit(s, EV.BASH, s.fx[i], s.fy[i], 1); } }
                else if (k == 2) { if (s.fk[i] != HK.FLIP && Math.Abs(dx) < T.hogW + T.half + far && s.y > f[2] - T.hogH && s.y - T.tall < f[2]) { Flip(s, i, d); Reward(s, T, i); s.stop = 5; s.inv = Math.Max(s.inv, 0.25); Emit(s, EV.BASH, s.x + dx * 0.5, cy, 1); } }
                else if (k == 3 && Math.Abs(dx) < T.heartR + T.half + far && Math.Abs(s.fy[i] - cy) < T.heartR + 0.7)
                {
                    Wound(s, T, i, 1); s.burst = 1; Reward(s, T, i); s.inv = Math.Max(s.inv, 0.3); s.vx = -Or(Sgn(dx), s.face) * 7; s.vy = -9; ToAir(s); Emit(s, EV.BASH | EV.HIT, s.fx[i] - Sgn(dx) * 0.7, cy, 1); return;
                }
            }
        }
        static void Stick(State s, int i, Level L, double more) { var f = L.foes[i]; double ax = s.fx[i] - f[1], ay = s.fy[i] - f[2]; Mode(s, i, VK.STUCK); s.ft[i] = -more; s.flen[i] = Math.Sqrt(ax * ax + ay * ay); s.ev |= EV.TURNGOLD; }

        // ---- the monsters
        static void FoesStep(State s, in Input I, Tuning T, Level L)
        {
            if (s.inv > 0) s.inv -= DT;
            Swing(s, T, L);
            if (T.ruleBurst == 0 && s.atk == 4 && s.parryT < DT * 1.5) Bash(s, T, L, 0.8, s.face);       // no bursts: the shield still bashes as it comes up
            for (int i = 0; i < L.foes.Length; i++) { s.ft[i] += DT; int k = (int)L.foes[i][0]; if (k == 1) FoeVine(s, T, L, i); else if (k == 2) Hog(s, T, L, i); else if (k == 3) Heart(s, T, L, i); }
            if (s.st == ST.AIR && s.atk != 3 && I.y <= 0) CatchFoeVine(s, T, L);
        }
        static void FoeVine(State s, Tuning T, Level L, int i)
        {
            var f = L.foes[i]; int k = s.fk[i]; double rx = f[1], ry = f[2], up = f[4], hy = ry + f[3] * up, t = s.ft[i], cy = s.y - 0.8;
            if (k == VK.IDLE)
            {
                double dx = s.x - rx, dy = (cy - ry) * up; s.fx[i] += (rx - s.fx[i]) * 0.12; s.fy[i] += (hy - s.fy[i]) * 0.12;
                if (t > 0.4 && Math.Abs(dx) < T.foeVineSee && dy > 0.6 && dy < 9.5 && s.inv <= 0 && !s.done && s.st != ST.DOWNED) { Mode(s, i, VK.TELL); s.fax[i] = s.x; s.fay[i] = cy; }
            }
            else if (k == VK.TELL)
            {
                if (t < T.foeVineTell - T.foeVineLock) { s.fax[i] = s.x + s.vx * T.foeVineLead; s.fay[i] = cy; }
                double dx = s.fax[i] - rx, dy = s.fay[i] - ry, q = Math.Sqrt(dx * dx + dy * dy) + 1e-6; s.fd[i] = dx < 0 ? -1 : 1;
                s.fx[i] += (rx - dx / q * 0.9 - s.fx[i]) * 0.14; s.fy[i] += (hy - up - s.fy[i]) * 0.14;
                if (t >= T.foeVineTell) { double far = Math.Min(T.foeVineReach, q + 1); s.fax[i] = rx + dx / q * far; s.fay[i] = ry + dy / q * far; Mode(s, i, VK.LUNGE); Emit(s, EV.BITE, s.fx[i], s.fy[i], 1); }
            }
            else if (k == VK.LUNGE)
            {
                double dx = s.fax[i] - s.fx[i], dy = s.fay[i] - s.fy[i], q = Math.Sqrt(dx * dx + dy * dy), m = T.foeVineV * DT; bool end = q <= m;
                double nx = end ? s.fax[i] : s.fx[i] + dx / q * m, ny = end ? s.fay[i] : s.fy[i] + dy / q * m; s.fx[i] = nx; s.fy[i] = ny;
                if (t > 0.05 && (BoxHit(s, L, nx, ny, 0.05, 0.1) >= 0 || ny > FloorAt(L, nx)) || t > 0.4) end = true;
                if (Math.Abs(nx - s.x) < T.half + T.foeVineHead && Math.Abs(ny - cy) < 0.95)
                {
                    int side = Or(Sgn(rx - s.x), s.face);
                    if (Guards(s, side) || s.st == ST.RIDE) { Parry(s, T, i, nx, ny); Stick(s, i, L, s.parried != 0 ? T.foeVineStun - T.foeVineStuck : 0); return; }
                    if (Hurt(s, T, L, Or(Sgn(s.x - rx), -s.face))) end = true;
                }
                if (end) Stick(s, i, L, 0);
            }
            else if (k == VK.STUCK) { if (t > T.foeVineStuck) Mode(s, i, VK.BACK); }
            else if (k == VK.BACK) { s.fx[i] += (rx - s.fx[i]) * 0.10; s.fy[i] += (hy - s.fy[i]) * 0.10; if (t > T.foeVineBack) Mode(s, i, VK.IDLE); }
            else if (k == VK.HELD) { if (s.st != ST.FOEVINE || s.obj != i) { Mode(s, i, VK.BACK); s.ft[i] = -0.5; } }
            else if (s.fy[i] < L.bounds[3]) { s.fvy[i] += 40 * DT; s.fx[i] += s.fvx[i] * DT; s.fy[i] += s.fvy[i] * DT; }       // cut: the head falls away
        }
        static void Parry(State s, Tuning T, int i, double x, double y) { s.parried = s.atk == 4 && s.parryT < T.parryTime ? 1 : 0; s.stop = s.parried != 0 ? 6 : 3; if (s.parried != 0) Reward(s, T, i); Emit(s, EV.BLOCK | (s.parried != 0 ? EV.BASH : 0), x, y, s.parried != 0 ? 1 : 0.5); }
        static void Hog(State s, Tuning T, Level L, int i)
        {
            var f = L.foes[i]; int k = s.fk[i]; double gy = f[2], lo = f[3] + T.hogW, hi = f[4] - T.hogW, t = s.ft[i], dx = s.x - s.fx[i];
            if (k == HK.DEAD) { if (s.fy[i] < L.bounds[3]) { s.fvy[i] += 50 * DT; s.fx[i] += s.fvx[i] * DT; s.fy[i] += s.fvy[i] * DT; } return; }
            if (k == HK.WALK)
            {
                s.fx[i] += s.fd[i] * T.hogWalk * DT; if (s.fx[i] < lo) s.fd[i] = 1; if (s.fx[i] > hi) s.fd[i] = -1;
                if (t > 0.3 && Math.Abs(dx) < T.hogSee && s.y > gy - 5 && s.y < gy + 0.8 && !s.done && s.st != ST.DOWNED) { Mode(s, i, HK.TELL); s.fd[i] = dx < 0 ? -1 : 1; }
            }
            else if (k == HK.TELL) { if (t < T.hogTell * 0.6) s.fd[i] = dx < 0 ? -1 : 1; if (t >= T.hogTell) { Mode(s, i, HK.CHARGE); Emit(s, EV.HOGCHARGE, s.fx[i], gy, 1); } }
            else if (k == HK.CHARGE) { s.fx[i] = Clamp(s.fx[i] + s.fd[i] * T.hogRun * DT, lo, hi); if (t > T.hogTime || s.fx[i] <= lo && s.fd[i] < 0 || s.fx[i] >= hi && s.fd[i] > 0) { Mode(s, i, HK.SKID); s.ev |= EV.TURNGOLD; } }
            else if (k == HK.SKID) { s.fx[i] = Clamp(s.fx[i] + s.fd[i] * T.hogRun * 0.35 * Math.Max(0, 1 - t / 0.3) * DT, lo, hi); if (t > T.hogSkid) Mode(s, i, HK.WALK); }
            else { s.fx[i] = Clamp(s.fx[i] + s.fvx[i] * DT, lo, hi); s.fvx[i] *= 0.94; if (t > T.hogFlip) Mode(s, i, HK.WALK); }
            s.fy[i] = gy; double top = gy - T.hogH;
            if (Math.Abs(s.x - s.fx[i]) > T.hogW + T.half - 0.14 || s.y < top || s.y - T.tall > gy || s.st == ST.DOWNED || s.st == ST.BURST || s.done) return;
            bool fall = s.st == ST.AIR && s.vy > 1 && s.y < top + 0.6;
            if (s.atk == 3) return;                                                    // the stab settles it next step
            if (s.fk[i] == HK.FLIP) { if (fall) { Reward(s, T, i); Bounce(s, T.bellyBounce, s.fx[i], top); } }
            else if (s.st == ST.RIDE && Math.Abs(s.vx) > 4) { Flip(s, i, Sgn(s.vx)); Reward(s, T, i); s.stop = 4; Emit(s, EV.BASH, (s.x + s.fx[i]) / 2, s.y - 0.5, 1); }
            else if (Guards(s, Or(Sgn(s.fx[i] - s.x), s.face)))
            {
                Parry(s, T, i, (s.x + s.fx[i]) / 2, s.y - 0.8);
                if (s.parried != 0) Flip(s, i, s.face); else { s.vx = -s.face * T.shove; if (s.fk[i] == HK.CHARGE) Mode(s, i, HK.SKID); }
            }
            else Hurt(s, T, L, Or(Sgn(s.x - s.fx[i]), -s.face));
        }
        /// <summary>Wrapped round the last lamp. fvx counts hits since it last lashed out.</summary>
        static void Heart(State s, Tuning T, Level L, int i)
        {
            int k = s.fk[i]; double t = s.ft[i], x = s.fx[i], y = s.fy[i], dx = s.x - x, dy = s.y - 0.8 - y, q = Math.Sqrt(dx * dx + dy * dy);
            if (k == BK.TELL) { if (t >= T.heartTell) { Mode(s, i, BK.LASH); Emit(s, EV.BITE, x, y, 1); } }
            else if (k == BK.LASH)
            {
                double r = T.heartR + (T.heartLashR - T.heartR) * Math.Min(1, t / (T.heartLash * 0.5));
                if (q < r + 0.35 && s.st != ST.BURST && s.atk != 3)
                {
                    if (Guards(s, Or(-Sgn(dx), s.face)))
                    {
                        Parry(s, T, i, s.x - Sgn(dx) * 0.6, s.y - 0.8); s.inv = Math.Max(s.inv, 0.3);
                        if (s.parried != 0) { Mode(s, i, BK.REEL); s.ev |= EV.TURNGOLD; return; }
                        s.vx = Sgn(dx) * T.shove; Mode(s, i, BK.SHELL); return;
                    }
                    Hurt(s, T, L, Or(Sgn(dx), -s.face));
                }
                if (t >= T.heartLash) Mode(s, i, BK.SHELL);
            }
            else if (k == BK.REEL) { if (t >= T.heartReel) Mode(s, i, BK.SHELL); }
            // while it lives its briars close the way from the ground to the sky: nobody climbs round it. They throw her back, and cost no heat.
            if (s.fhp[i] > 0 && s.x > x + T.heartWall && s.x < x + 6)
            {
                s.x = x + T.heartWall; if (s.st == ST.DOWNED) { s.vx = -3; return; }
                s.vx = -T.heartWallV; s.vy = Math.Min(s.vy, -5); s.cut = false; if (s.atk != 3) { ToAir(s); s.@lock = 0.14; }
                s.y -= 0.02; Emit(s, EV.CLANG, x + T.heartWall + 0.3, s.y - 0.8, 0.4);
            }
            if (k == BK.SHELL && s.fhp[i] > 0 && q < T.heartR * 0.75 && s.atk == 0 && s.st != ST.BURST) Hurt(s, T, L, Or(Sgn(dx), -s.face));
        }

        // ---- swinging on a vine that has bitten and stuck
        static void CatchFoeVine(State s, Tuning T, Level L)
        {
            double hx = s.x + s.face * 0.12, hy = s.y - T.hand;
            for (int i = 0; i < L.foes.Length; i++)
            {
                var f = L.foes[i]; if (f[0] != 1 || f[4] < 0 || s.fk[i] != VK.STUCK || s.cool > 0 && s.coolId == ID.FOE + i) continue;
                double ax = s.fx[i] - f[1], ay = s.fy[i] - f[2], u = Clamp(((hx - f[1]) * ax + (hy - f[2]) * ay) / (ax * ax + ay * ay + 1e-6), 0, 1), ex = hx - f[1] - ax * u, ey = hy - f[2] - ay * u, R = u * s.flen[i];
                if (ex * ex + ey * ey > T.foeVineGrab * T.foeVineGrab || R < 1.2) continue;
                double th = Clamp(DMath.Atan2(hx - f[1], hy - f[2]), -1.1, 1.1), a = DMath.Sin(th), c = DMath.Cos(th); if (Blocked(s, L, T, f[1] + a * (R + T.com), f[2] + c * (R + T.com) + T.hand - T.com)) continue;       // no room to hang here
                double vx = s.vx, vy = s.vy; bool two = HandOf(s, 1) < 0; Go(s, ST.FOEVINE); s.obj = i; Grip(s, two ? 2 : 1); s.atk = 0; s.R = R; s.th = th;
                s.om = Clamp((vx * DMath.Cos(s.th) - vy * DMath.Sin(s.th)) / (R + T.com) * 1.1, -3.6, 3.6); s.vx = 0; s.vy = 0; Mode(s, i, VK.HELD); HangFrom(s, T, L, i); Reward(s, T, i); Emit(s, EV.CATCH, s.hx, s.hy, 1); return;
            }
        }
        static void HangFrom(State s, Tuning T, Level L, int i)
        {
            var f = L.foes[i]; double a = DMath.Sin(s.th), c = DMath.Cos(s.th); s.hx = f[1] + a * s.R; s.hy = f[2] + c * s.R; s.hx2 = s.hx + a * 0.16; s.hy2 = s.hy + c * 0.16; s.bodyA = s.th; s.bodyW = s.om;
            s.x = s.hx + a * T.com; s.y = s.hy + c * T.com + T.hand - T.com; s.fx[i] = f[1] + a * (s.R + 1.1); s.fy[i] = f[2] + c * (s.R + 1.1);
        }
        static void FoesMode(State s, in Input I, Tuning T, Level L)
        {
            if (s.st == ST.DOWNED)
            {
                if (s.stT < T.downTime)
                {
                    s.vy = Math.Min(T.fallMax, s.vy + T.gravDown * DT); s.vx *= 0.97; double nx = s.x + s.vx * DT, ny = s.y + s.vy * DT; if (BoxHit(s, L, nx, s.y - 0.05, T.half, T.tall - 0.1) < 0) s.x = nx;
                    double g = Support(s, L, s.x, s.y, T); s.y = Math.Min(g, ny); return;
                }
                var p = L.checks[s.cp]; s.x = p[0]; s.y = p[1]; s.vx = 0; s.vy = 0; s.face = 1; s.hands[0] = 0; s.hands[1] = 0; s.atk = 0; s.heat = 1; s.heatT = 0; s.last = s.last2 = s.last3 = -1; s.inv = 0.8; s.burst = 1;
                for (int j = 0; j < L.foes.Length; j++) if (L.foes[j][0] != 3 && s.fhp[j] > 0) ResetFoe(s, L, j, false); else if (L.foes[j][0] == 3 && s.fhp[j] > 0) { Mode(s, j, BK.SHELL); s.fvx[j] = 0; }
                Go(s, ST.GROUND); return;
            }
            int i = s.obj; double len = s.R + T.com, o = s.th;
            s.om += (-T.foeSwingG / len * DMath.Sin(s.th) - s.om * 0.18) * DT; if (I.x != 0) { s.om += I.x * (s.om * I.x >= 0 ? T.foePump : 0.9) * DT; if (s.atk == 0) s.face = I.x; }
            s.th = Clamp(s.th + s.om * DT, -1.15, 1.15); if (Math.Abs(s.th) >= 1.15) s.om *= 0.5;
            HangFrom(s, T, L, i); if (Blocked(s, L, T, s.x, s.y)) { s.th = o; s.om *= -0.35; HangFrom(s, T, L, i); }      // the last pose was free: go back to it and swing the other way
            double w = s.om * len, a = DMath.Sin(s.th), c = DMath.Cos(s.th); s.vx = w * c; s.vy = -w * a;
            if (s.jbuf > 0 && s.stT > 0.06 || s.stT > 6) { LetGo(s); s.cool = 0.35; s.coolId = ID.FOE + i; Fling(s, w * c * T.foeFlingX + I.x * 2, -Math.Abs(w * a) * 0.5 - T.foeFlingY, T); Emit(s, EV.FLING, s.x, s.y - 0.9, Math.Abs(w) / 14); }
            else if (I.y > 0 && s.stT > 0.15) { LetGo(s); s.cool = 0.35; s.coolId = ID.FOE + i; ToAir(s); }
        }
    }
}
