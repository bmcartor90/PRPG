using System;

// Her movement, heat, burst, knots, lamps and leaves, and Step. A line-for-line port of core.js: same names, same order, same sums.
// Nothing in Step allocates.
namespace Lamplight
{
    /// <summary>Every number that shapes how the game feels. Grouped by the stat that would govern it.</summary>
    public sealed partial class Tuning
    {
        // Switches: every rule his game does not have. 1 on, 0 off.
        public double ruleHeat = 1;   // off: heat stays at heatFixed, so her speed and the lamp never change, and leaves open by nearness alone
        public double ruleBurst = 1;   // off: the shield only blocks, bashes and rides
        public double ruleWallTurn = 1;   // off: running into a wall just stops her, and a leap or a vault does not hand her speed back
        public double ruleNoStamina = 1;   // his stamina bar is not built here. Nothing reads this yet

        // AGILITY (his design: Jump, Speed, Acceleration, Air control)
        public double run = 8.5, heatRun = 1.1, accel = 60, brake = 58, coast = 36, overDrag = 9;
        public double jumpV = 18.4, slideJump = 15.2, leapVx = 10.8, leapVy = 16.2;
        public double airAccel = 38, airCoast = 3, airSoft = 0.6;
        public double burstV = 18, burstMax = 23, burstTime = 0.13, burstKeep = 0.95, burstAdd = 1.5, knotAdd = 5, burstUp = 0.62, burstWait = 0.42;

        // BODY (his design: climbing and pull-ups, two hands or one; here also the push behind the shield)
        public double climbV = 12.5, hopLess = 0.10, hopMin = 0.55, hopWait = -3, wallNear = 0.5, leapLate = 0.12, catchV = 0.4;
        public double wallCling = 0.15, clingTime = 1.0, wallSlide = 3.6, wallGrip = 8, vaultTime = 0.17, vaultMin = 9, ledgeReach = 1.88;
        public double guardWalk = 3.6, rideDrag = 0.6, rideG = 46, rideKick = 13, rideMin = 2.2, rideMax = 22;

        // MIND (how far the lamp wakes things. How early a monster shows its tell is in foes.js)
        public double heatMax = 5, heatFixed = 3, dunk = 1, heatGrace = 1.5, heatDrain = 0.6, wake0 = 3.4, wake1 = 3.4, wakeHeat = 1.1, flashR = 8, flashTime = 0.4;

        // ON NO STAT: the body, gravity, forgiveness, hands, the light in the world
        public double half = 0.28, tall = 1.5, low = 0.85, hand = 1.78, com = 0.98, maxV = 23, fallMax = 21;
        public double gravUp = 47, gravDown = 59, cut = 2.6, hangV = 3, hangG = 0.55, slopeAccel = 10, slopeCap = 4, crestLaunch = 5, turnMin = 4.5, turnFlip = 1.2;
        public double coyote = 0.10, buffer = 0.13, burstBuf = 0.12, tapTime = 0.15, skipTime = 0.12, skipGain = 0.6, cornerPop = 0.5, wallCoyote = 0.20, wallStick = 0.16;
        public double wallTurn = 0.82, wallRunMax = 14, wallGravUp = 33, wallFast = 10, leapLock = 0.13, leapKeep = 0.94;
        public double slideMin = 4, slideDrag = 3.4, slideG = 29, slideKick = 1.08, crawl = 3.4, drawTime = 0.16, stowTime = 0.20, shieldRest = 1.1;
        public double lampR = 2.1, lampTime = 0.35, waveV = 15, waveStart = 2, waveMax = 46, waveAgain = 3.4, waveBand = 1.6, leafOpen = 9, leafClose = 2.4, leafHold = 0.9, leafWaveHold = 2.4, leafStand = 0.4;
    }

    public static partial class Sim
    {
        public const double DT = 1.0 / 60;

        public static double Clamp(double v, double a, double b) => v < a ? a : v > b ? b : v;
        public static int Sgn(double v) => v > 0 ? 1 : v < 0 ? -1 : 0;
        public static double Toward(double v, double t, double d) => v < t ? Math.Min(t, v + d) : Math.Max(t, v - d);
        public static double Cap(State s, Tuning T) => T.run + s.heat * T.heatRun;

        public static State MakeState(Level L)
        {
            var s = new State { x = L.start[0], y = L.start[1], face = 1, coolId = -1, wallB = -1, wallId = -1, leafOn = -1, drawT = 1, stowT = 1, obj = -1, burst = 1, flashT = 9, heat = 1, last = -1, last2 = -1, last3 = -1 };
            for (int i = 0; i < MAX.LAMP; i++) s.wave[i] = -1;
            ToysInit(s, L); FoesInit(s, L); return s;
        }

        // ---- the map
        public static double FloorAt(Level L, double x)
        {
            var f = L.floor; int n = f.Length; if (x <= f[0][0]) return f[0][1];
            for (int i = 1; i < n; i++) if (x < f[i][0]) { var a = f[i - 1]; var b = f[i]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); }
            return f[n - 1][1];
        }
        public static double SlopeAt(Level L, double x)
        {
            var f = L.floor; int n = f.Length; if (x <= f[0][0]) return 0;
            for (int i = 1; i < n; i++) if (x < f[i][0]) return (f[i][1] - f[i - 1][1]) / (f[i][0] - f[i - 1][0]);
            return 0;
        }
        static bool Broken(State s, double[] b) => b.Length > 4 && b[4] > 1 && s.knot[(int)b[4] - 2] > 0;
        /// <summary>The first solid box that touches a body, or -1. Broken knots do not count.</summary>
        public static int BoxHit(State s, Level L, double x, double y, double hw, double h)
        {
            double x0 = x - hw, x1 = x + hw, y0 = y - h;
            for (int i = 0; i < L.boxes.Length; i++) { var b = L.boxes[i]; if (x1 > b[0] && x0 < b[2] && y > b[1] + 1e-6 && y0 < b[3] && !Broken(s, b)) return i; }
            return -1;
        }
        public static bool Blocked(State s, Level L, Tuning T, double x, double y) => BoxHit(s, L, x, y, T.half, T.tall) >= 0 || y > FloorAt(L, x);
        /// <summary>The highest surface at or just below y. Sets leafOn when it is a leaf.</summary>
        public static double Support(State s, Level L, double x, double y, Tuning T)
        {
            double g = FloorAt(L, x), hw = T.half - 0.05; int k = -1;
            for (int i = 0; i < L.boxes.Length; i++) { var b = L.boxes[i]; if (x + hw > b[0] && x - hw < b[2] && b[1] >= y - 0.02 && b[1] < g && !Broken(s, b)) g = b[1]; }
            for (int i = 0; i < L.leaves.Length; i++) { var p = L.leaves[i]; if (s.leaf[i] > T.leafStand && Math.Abs(x - p[0]) < p[2] + 0.18 && p[1] >= y - 0.02 && p[1] < g) { g = p[1]; k = i; } }
            s.leafOn = k; return g;
        }
        public static int WaterAt(Level L, double x, double y) { for (int i = 0; i < L.water.Length; i++) { var w = L.water[i]; if (x > w[0] && x < w[1] && y > w[2] + 0.35) return i; } return -1; }

        // ---- small things the other files use too
        public static void Emit(State s, int bit, double x, double y, double m = 1) { s.ev |= bit; s.ex = x; s.ey = y; s.em = Math.Max(s.em, m); }
        public static bool Held(int st) => st == ST.HANG || st == ST.VAULT || (st >= ST.VINE && st <= ST.FOEVINE);
        public static void Go(State s, int st)
        {
            s.st = st; s.stT = 0;
            if (st != ST.GROUND && st != ST.SLIDE && st != ST.RIDE) { s.gT = 0; s.turnT = 0; s.slope = 0; }
            if (!Held(st)) { if (s.hands[0] == 3) s.hands[0] = 0; if (s.hands[1] == 3) s.hands[1] = 0; s.twoHands = false; s.obj = st == ST.ROPE ? s.obj : -1; }
        }
        public static void ToAir(State s) { Go(s, ST.AIR); s.low = false; s.leafOn = -1; }
        /// <summary>A new touch pays one heat; one of the last three pays nothing. Anything but the very last gives the burst back.</summary>
        public static bool Touch(State s, Tuning T, int id)
        {
            s.touches++; bool isNew = id != s.last && id != s.last2 && id != s.last3;
            if (id != s.last)
            {
                s.burst = 1;
                if (isNew) { s.last3 = s.last2; s.last2 = s.last; } else if (id == s.last2) s.last2 = s.last; else { s.last3 = s.last2; s.last2 = s.last; }
                s.last = id;
            }
            if (id != s.wallId) { s.wallN = 0; s.wallId = id < 100 ? id : -1; }
            if (isNew) { s.combo++; if (s.combo > s.bestCombo) s.bestCombo = s.combo; Gain(s, T, 1); }
            return isNew;
        }
        public static void Gain(State s, Tuning T, double n)
        {
            if (T.ruleHeat == 0) { s.heat = (int)T.heatFixed; return; }
            int h = s.heat; s.heat = (int)Clamp(s.heat + n, 0, T.heatMax); s.heatT = 0; if (s.heat > h) s.ev |= EV.HEAT; else if (s.heat < h) s.ev |= EV.COOL;
        }
        public static double WakeRadius(State s, Tuning T) => s.heat <= 0 ? T.wake0 : T.wake1 + T.wakeHeat * s.heat;

        // hands[0] is her right, hands[1] her left: 0 empty, 1 sword, 2 shield, 3 gripping
        public static int HandOf(State s, int item) => s.hands[0] == item ? 0 : s.hands[1] == item ? 1 : -1;
        public static int Draw(State s, int item)
        {
            int h = HandOf(s, item); if (h >= 0) { if (item == 2) s.shieldT = 0; return h; }
            int want = item == 1 ? s.swordHand : 1 - s.swordHand; h = s.hands[want] == 0 ? want : s.hands[1 - want] == 0 ? 1 - want : -1; if (h < 0) return -1;
            s.hands[h] = item; s.drawT = 0; s.drawHand = h; s.drawItem = item; if (item == 2) s.shieldT = 0; s.ev |= EV.DRAW; return h;
        }
        public static int Stow(State s, int item) { int h = HandOf(s, item); if (h < 0) return -1; s.hands[h] = 0; s.stowT = 0; s.stowHand = h; s.stowItem = item; s.ev |= EV.STOW; return h; }
        public static int FreeHand(State s)
        {
            if (s.hands[0] == 0 && s.hands[1] == 0) return 1 - s.swordHand; if (s.hands[0] == 0) return 0; if (s.hands[1] == 0) return 1;
            int h = Stow(s, 2); if (h < 0) h = Stow(s, 1); return h;
        }
        public static int Grip(State s, int n)
        {
            if (n == 2) { Stow(s, 2); Stow(s, 1); s.hands[0] = s.hands[1] = 3; s.twoHands = true; return 0; }
            if (s.hands[0] == 3 || s.hands[1] == 3) return s.hands[0] == 3 ? 0 : 1;
            int h = FreeHand(s); s.hands[h] = 3; s.twoHands = false; return h;
        }
        public static void Fling(State s, double vx, double vy, Tuning T) { s.vx = Clamp(vx, -T.maxV, T.maxV); s.vy = Clamp(vy, -32, T.fallMax); if (Math.Abs(s.vx) > 1) s.face = Sgn(s.vx); s.cut = false; s.jbuf = 0; s.ev |= EV.FLING; ToAir(s); }

        static void Leap(State s, Tuning T, int away)
        {
            s.wallN++; s.vx = away * Math.Max(T.leapVx, s.store * T.leapKeep); s.vy = -T.leapVy; s.@lock = T.leapLock; s.face = away; s.jbuf = 0; s.cut = false; s.wallC = 0; s.coy = 0; ToAir(s); Emit(s, EV.LEAP, s.x - away * T.half, s.y - 0.6, 1);
        }
        // Jump while pushing into the wall: up it, and she never lets go. Each one gives a little less.
        static void Climb(State s, Tuning T, int q)
        {
            double k = Math.Max(T.hopMin, 1 - T.hopLess * s.wallN); s.wallN++; s.wd = q; s.face = q; s.vx = 0; s.vy = -T.climbV * k; s.@lock = T.leapLate; s.jbuf = 0; s.cut = false; s.wallC = 0; s.coy = 0; Go(s, ST.WALL); Emit(s, EV.LEAP, s.x + q * T.half, s.y - 0.6, 1);
        }
        static void StartBurst(State s, in Input I, Tuning T)
        {
            if (T.ruleBurst == 0) { s.bbuf = 0; return; }
            int dx = I.x, dy = I.y; if (dx == 0 && dy == 0) dx = s.st == ST.WALL || s.st == ST.HANG ? -s.wd : s.face;
            if ((s.st == ST.WALL || s.st == ST.HANG) && dx == s.wd) dx = dy != 0 ? 0 : -s.wd;
            if ((s.st == ST.GROUND || s.st == ST.SLIDE || s.st == ST.RIDE) && dy > 0) { dy = 0; dx = dx != 0 ? dx : s.face; }
            double k = dx != 0 && dy != 0 ? 0.7071067811865476 : 1, sp = Math.Sqrt(s.vx * s.vx + s.vy * s.vy);
            s.burstV = Clamp(Math.Max(sp, s.st == ST.WALL ? s.store : 0) + T.burstAdd, T.burstV, T.burstMax); s.bdx = dx * k; s.bdy = dy * k; if (dx != 0) s.face = dx;
            if (Draw(s, 2) < 0) { Stow(s, 1); Draw(s, 2); }
            s.burst = 0; s.bbuf = 0; s.bHold = 0; s.burstT = T.burstTime; s.burstC = T.burstWait; s.cut = false; s.wallC = 0; s.atk = 0; s.flashT = 0; s.flashX = s.x; s.flashY = s.y - 0.9;
            Go(s, ST.BURST); s.low = false; Emit(s, EV.BURST, s.x, s.y - 0.9, s.burstV / 20);
        }
        static void EndBurst(State s, Tuning T) { double v = s.burstV * T.burstKeep; s.vx = s.bdx * v; s.vy = s.bdy < 0 ? s.bdy * v * T.burstUp : s.bdy * v; ToAir(s); }

        // a knot of briar across the road: a cut, a burst or a ride goes through it, and she comes out faster
        static void Smash(State s, Tuning T, Level L, int i)
        {
            var b = L.boxes[i]; int k = (int)b[4] - 2, q = s.st == ST.BURST ? Sgn(s.bdx) : Sgn(s.vx); if (q == 0) q = s.face; double v = Math.Max(Math.Abs(s.vx), Cap(s, T) + T.knotAdd);
            s.knot[k] = s.n; Touch(s, T, ID.KNOT + k); s.stop = 3; if (s.st == ST.BURST) { if (s.bdx != 0) s.burstV = Math.Min(T.burstMax, Math.Max(s.burstV, v)); } else s.vx = q * Math.Min(T.maxV, v);
            Emit(s, EV.KNOT | EV.HIT, (b[0] + b[2]) / 2, Clamp(s.y - 0.9, b[1], b[3]), 1);
        }
        static void CutKnots(State s, Tuning T, Level L)
        {
            bool bash = T.ruleBurst == 0 && s.atk == 4 && s.parryT < 0.05;
            if (!bash && ((s.atk != 1 && s.atk != 2) || !(s.atkT >= T.cutWind && s.atkT < T.cutEnd))) return;
            double a = s.x - s.face * 0.25, c = s.x + s.face * (bash ? 1.1 : T.cutReach), x0 = Math.Min(a, c), x1 = Math.Max(a, c);
            for (int i = 0; i < L.boxes.Length; i++) { var b = L.boxes[i]; if (Level.Kind(b) > 1 && s.knot[(int)b[4] - 2] == 0 && x1 > b[0] && x0 < b[2] && s.y + 0.1 > b[1] && s.y - 1.9 < b[3]) Smash(s, T, L, i); }
        }
        /// <summary>Moves her sideways. 0 when free, or the side that was hit.</summary>
        static int MoveX(State s, Tuning T, Level L, double h)
        {
            double nx = s.x + s.vx * DT; int i = BoxHit(s, L, nx, s.y - 0.02, T.half, h - 0.04);
            if (i >= 0 && Level.Kind(L.boxes[i]) > 1 && (s.st == ST.BURST || s.st == ST.RIDE && Math.Abs(s.vx) > 6)) { Smash(s, T, L, i); i = BoxHit(s, L, nx, s.y - 0.02, T.half, h - 0.04); }
            if (i < 0) { s.x = Clamp(nx, L.bounds[0] + 0.5, L.bounds[2] - 0.5); return 0; }
            var b = L.boxes[i]; int q = s.x < (b[0] + b[2]) / 2 ? 1 : -1; s.x = q > 0 ? b[0] - T.half - 1e-4 : b[2] + T.half + 1e-4; s.wallB = i; return q;
        }
        /// <summary>Moves her up or down. True when she lands.</summary>
        static bool MoveY(State s, Tuning T, Level L, double h)
        {
            double ny = s.y + s.vy * DT, g;
            if (s.vy < 0)
            {
                int i = BoxHit(s, L, s.x, ny, T.half - 0.04, h);
                if (i >= 0)
                {
                    for (int k = 1; k <= 5; k++) for (int q = -1; q <= 1; q += 2) { double x = s.x + q * k * 0.09; if (BoxHit(s, L, x, ny, T.half - 0.04, h) < 0 && BoxHit(s, L, x, s.y - 0.02, T.half, h - 0.04) < 0) { s.x = x; s.y = ny; return false; } }
                    s.vy = 0; return false;
                }
                s.y = ny; g = FloorAt(L, s.x); if (s.y > g) { s.y = g; return true; } return false;
            }
            g = Support(s, L, s.x, s.y, T); if (ny >= g) { s.y = g; return true; } s.leafOn = -1; s.y = ny; return false;
        }
        static void Land(State s, Tuning T, double y) { double v = s.vy; s.y = y; s.burst = 1; s.vy = 0; int k = s.leafOn; Go(s, ST.GROUND); s.gT = 0; s.leafOn = k; if (k >= 0) Touch(s, T, ID.LEAF + k); Emit(s, EV.LAND, s.x, y, v / 20); }
        /// <summary>In the air against a wall: pop over it, vault it, or run up it.</summary>
        static void ReachWall(State s, in Input I, Tuning T, Level L, int q)
        {
            var b = L.boxes[s.wallB]; bool fast = s.st == ST.BURST, turn = T.ruleWallTurn != 0; double sp = Math.Max(Math.Abs(s.vx), fast ? s.burstV * Math.Abs(s.bdx) : 0), edge = q > 0 ? b[0] : b[2], top = b[1]; int id = ID.WALL + s.wallB;
            double above = top - (s.y - T.ledgeReach); bool clear = BoxHit(s, L, edge + q * 0.34, top - 0.02, T.half, T.tall) < 0 && BoxHit(s, L, edge - q * (T.half + 0.01), top - 0.02, T.half, T.tall) < 0 && FloorAt(L, edge + q * 0.34) > top - 0.4;
            if (clear && s.y - top < T.cornerPop && s.vy > -6) { s.x = edge - q * (T.half - 0.08); s.y = top - 1e-3; s.vx = q * sp; if (s.vy > 0) s.vy = 0; if (fast) ToAir(s); return; }
            if (Level.Kind(b) == 1) { s.vx = 0; if (fast) ToAir(s); return; }
            s.wd = q; s.face = q;
            if (clear && above >= 0 && s.vy > -9 && !(s.cool > 0 && s.coolId == ID.WALL))
            {
                s.store = turn ? Math.Max(sp, s.st == ST.WALL ? s.store : 0) : 0; s.hx = edge; s.hy = top; s.hx2 = edge; s.hy2 = top; s.x0 = s.x; s.y0 = s.y;
                if (I.x == q || sp > 7) { Touch(s, T, id); Go(s, ST.VAULT); Grip(s, 1); Emit(s, EV.VAULT, edge, top, sp / 20); } else { Go(s, ST.HANG); Grip(s, 1); s.y = top + T.hand; s.th = 0; Emit(s, EV.CATCH, edge, top, 1); }
                s.vx = 0; s.vy = 0; return;
            }
            if (s.y - 0.9 < top || s.y - 1.1 > b[3]) { s.vx = 0; if (fast) ToAir(s); return; }
            if (I.x == q || sp > 7 || fast)
            {
                bool fresh = s.wallId != id; s.store = sp > 7 && turn ? sp : T.run * 0.9;
                if (sp > 7 && fresh && turn) s.vy = -Math.Min(T.wallRunMax, sp * T.wallTurn + Math.Max(0, -s.vy) * 0.35);
                if (!fresh && I.x == q && s.vy > T.catchV) s.vy = T.catchV;
                Touch(s, T, id); s.wallId = id; s.vx = 0; s.@lock = 0; Go(s, ST.WALL); Emit(s, EV.CATCH, edge, s.y - 1, sp / 20); return;
            }
            s.vx = 0; if (fast) ToAir(s);
        }

        // ---- her modes
        // after the last lamp is lit she steps back to look at it
        static int StepBack(State s, Level L)
        {
            int k = 0; while (k < L.lamps.Length - 1 && L.lamps[k][2] == 0) k++; double to = L.lamps[k][0] - 2.6 - s.x;
            if (s.doneN < 20 || Math.Abs(to) < 0.35) { if (s.doneN > 40 && Math.Abs(s.vx) < 1) s.face = 1; return 0; } return Sgn(to);
        }
        static void GroundMode(State s, in Input I, Tuning T, Level L)
        {
            bool roof = BoxHit(s, L, s.x, s.y - 0.02, T.half, T.tall) >= 0; int dir = s.done ? StepBack(s, L) : I.x; double sp = Math.Abs(s.vx); s.gT += DT; s.burst = s.burstC > 0 ? s.burst : 1;
            bool onFloor = s.leafOn < 0 && s.y > FloorAt(L, s.x) - 0.03; s.slope = onFloor ? SlopeAt(L, s.x) : 0;
            if (s.st == ST.GROUND && s.atk != 4 && ((I.y > 0 && sp > T.slideMin) || roof)) { s.turnT = 0; Go(s, ST.SLIDE); }
            if (s.st == ST.SLIDE && !roof && (I.y <= 0 || sp < 1.5)) Go(s, ST.GROUND);
            if (s.st == ST.RIDE && !roof && (sp < T.rideMin || (I.y <= 0 && !I.shield) || (dir != 0 && dir * s.vx < -1))) Go(s, ST.GROUND);
            s.low = s.st != ST.GROUND;
            if (s.st != ST.GROUND)
            {
                bool r = s.st == ST.RIDE; s.vx += s.slope * (r ? T.rideG : T.slideG) * DT; s.vx = Toward(s.vx, 0, (r ? T.rideDrag : T.slideDrag * (sp > 17 ? 3 : 1)) * DT);
                if (roof && Math.Abs(s.vx) < T.crawl) s.vx = (dir != 0 ? dir : s.face) * T.crawl; if (Math.Abs(s.vx) > 1) s.face = Sgn(s.vx); if (r) s.vx = Clamp(s.vx, -T.rideMax, T.rideMax);
            }
            else if (s.atk == 4) { s.vx = Toward(s.vx, dir * T.guardWalk, T.brake * DT); }
            else
            {
                if (dir != 0 && dir * s.vx < -T.turnMin && s.turnT <= 0) { s.turnT = 0.001; Emit(s, EV.SKID, s.x, s.y, sp / 20); }
                if (s.turnT > 0) { s.turnT += DT; if (dir * s.vx > -T.turnFlip || dir == 0) { s.turnT = 0; if (dir != 0) s.face = dir; } } else if (dir != 0 && dir * s.vx > -T.turnMin) s.face = dir;
                double lim = s.done ? 3.4 : Cap(s, T) + Math.Max(0, s.slope * dir) * T.slopeCap;
                if (dir != 0) { if (dir * s.vx < 0) s.vx = Toward(s.vx, 0, T.brake * DT); else if (sp < lim) s.vx = Toward(s.vx, dir * lim, T.accel * DT * (sp > T.run ? 0.45 : 1)); else s.vx = Toward(s.vx, dir * lim, T.overDrag * DT); }
                else s.vx = Toward(s.vx, 0, (s.done ? 22 : T.coast) * DT);
                if (s.slope * s.vx > 0 && dir != 0) s.vx += s.slope * T.slopeAccel * DT;
            }
            s.vx = Clamp(s.vx, -T.maxV, T.maxV);
            if (s.jbuf > 0 && !roof && !s.done)
            {
                bool skip = s.gT < T.skipTime && Math.Abs(s.vx) > T.run * 0.8; int st = s.st;
                if (st != ST.GROUND) { s.vx *= T.slideKick; s.vy = -T.slideJump; s.ev |= EV.LAUNCH; } else s.vy = -T.jumpV;
                if (skip) s.vx += Sgn(s.vx) * T.skipGain; if (s.slope * s.vx < 0) s.vy += s.slope * Math.Abs(s.vx) * 0.45;
                s.jbuf = 0; s.coy = 0; s.cut = true; ToAir(s); s.y -= 0.02; Emit(s, EV.JUMP, s.x, s.y, 1); return;
            }
            double was = s.slope, x0 = s.x; int q = MoveX(s, T, L, s.low || roof ? T.low : T.tall); s.dist += (s.x - x0) * s.face;
            if (q != 0) { if (Math.Abs(s.vx) > 7 && s.st == ST.GROUND && s.atk != 4) { s.y -= 0.05; Go(s, ST.AIR); ReachWall(s, I, T, L, q); return; } if (s.st != ST.GROUND && !roof) Go(s, ST.GROUND); s.vx = 0; }
            double g = Support(s, L, s.x, s.y - 0.6, T), now = s.leafOn < 0 && g > FloorAt(L, s.x) - 0.03 ? SlopeAt(L, s.x) : 0, rise = was * s.vx;
            bool crest = rise < -1.4 && now * s.vx - rise > T.crestLaunch && I.y <= 0;
            if (g - s.y > 0.12 + Math.Abs(s.vx) * DT * 0.9 || crest) { s.vy = Math.Min(rise, 2); s.coy = T.coyote; s.cut = false; if (rise < -3) s.ev |= EV.LAUNCH; ToAir(s); s.y = Math.Min(s.y + s.vy * DT, Support(s, L, s.x, s.y - 0.6, T)); s.leafOn = -1; return; }
            if (BoxHit(s, L, s.x, g - 0.02, T.half - 0.05, T.low - 0.05) < 0) s.y = g; else { s.vx = 0; s.x = x0; }
        }
        static void AirMode(State s, in Input I, Tuning T, Level L)
        {
            int dir = s.done ? 0 : I.x, q; double c = Cap(s, T), sp = Math.Abs(s.vx);
            if (s.@lock <= 0) { if (dir != 0) { if (dir * s.vx < c) s.vx = Math.Min(c, dir * s.vx + T.airAccel * DT) * dir; if (dir * s.vx > -T.turnMin && s.atk == 0) s.face = dir; } else s.vx = Toward(s.vx, 0, (sp > c ? T.airSoft : T.airCoast) * DT); }
            double g = s.vy < 0 ? T.gravUp : T.gravDown; if (s.vy < 0 && s.cut && !I.jump) g *= T.cut; else if (Math.Abs(s.vy) < T.hangV && I.jump && s.atk != 3) g *= T.hangG;
            s.vy = Math.Min(s.atk == 3 ? Math.Max(T.fallMax, s.vy) : T.fallMax, s.vy + g * DT);
            if (s.jbuf > 0)
            {
                if (s.coy > 0) { s.vy = -T.jumpV; s.jbuf = 0; s.coy = 0; s.cut = true; Emit(s, EV.JUMP, s.x, s.y, 1); }
                else if (s.wallC > 0 && dir != s.wd) { Leap(s, T, -s.wd); return; }
                else for (q = 1; q >= -1; q -= 2)
                {
                    int k = BoxHit(s, L, s.x + q * T.wallNear, s.y - 0.4, T.half, 0.8); if (k < 0 || Level.Kind(L.boxes[k]) == 1 || (dir == q && s.wallId == ID.WALL + k && s.vy <= T.hopWait)) continue;
                    var b = L.boxes[k]; s.store = sp; Touch(s, T, ID.WALL + k); s.wallId = ID.WALL + k;
                    if (dir == q) { s.wallB = k; s.x = q > 0 ? b[0] - T.half - 1e-4 : b[2] + T.half + 1e-4; Climb(s, T, q); } else { s.wd = q; Leap(s, T, -q); }
                    return;
                }
            }
            if (s.atk != 3 && ToysCatch(s, I, T, L)) return;
            q = MoveX(s, T, L, T.tall); if (q != 0) { ReachWall(s, I, T, L, q); if (s.st != ST.AIR) return; }
            if (MoveY(s, T, L, T.tall)) { Land(s, T, s.y); if (I.y > 0 && Math.Abs(s.vx) > T.slideMin) Go(s, I.shield ? ST.RIDE : ST.SLIDE); }
        }
        static void BurstMode(State s, in Input I, Tuning T, Level L)
        {
            s.burstT -= DT; s.vx = s.bdx * s.burstV; s.vy = s.bdy * s.burstV; FoesBash(s, T, L); if (s.st != ST.BURST) return;
            if (s.jbuf > 0 && Support(s, L, s.x, s.y, T) - s.y < 0.5) { s.vy = -T.slideJump; s.jbuf = 0; s.cut = true; ToAir(s); Emit(s, EV.JUMP | EV.LAUNCH, s.x, s.y, 1); return; }
            if (s.stT > 0.04 && ToysCatch(s, I, T, L)) return;
            int q = MoveX(s, T, L, T.tall * 0.9); if (q != 0) { s.vx = q * s.burstV * Math.Abs(s.bdx); ReachWall(s, I, T, L, q); if (s.st != ST.BURST) return; }
            if (s.bdy == 0) { double g = Support(s, L, s.x, s.y - 0.5, T); if (g < s.y) s.y = g; s.leafOn = -1; }
            else if (MoveY(s, T, L, T.tall) && s.bdy > 0) { double v = s.burstV * (s.bdx != 0 ? 0.95 : 0); Land(s, T, s.y); s.vx = Sgn(s.bdx) * v; if (v != 0 && I.y > 0) Go(s, I.shield ? ST.RIDE : ST.SLIDE); return; }
            FoesBash(s, T, L); if (s.st == ST.BURST && s.burstT <= 0) EndBurst(s, T);
        }
        static void WallMode(State s, in Input I, Tuning T, Level L)
        {
            int q = s.wd; double slow = I.x == q && s.stT < T.clingTime ? T.wallCling : T.wallSlide; bool up = s.vy < 0;
            if (up) s.vy += T.wallGravUp * DT; else s.vy = Toward(s.vy, I.y > 0 ? T.wallFast : slow, T.wallGrip * DT * (s.vy > T.wallSlide ? 6 : 3));
            if (I.x == -q && s.@lock > 0) { Leap(s, T, -q); return; }
            if (s.jbuf > 0 && I.x != q) { Leap(s, T, -q); return; }
            if (s.jbuf > 0 && (s.wallN == 0 || s.vy > T.hopWait)) Climb(s, T, q);
            if (I.x == -q || (I.x == 0 && s.stT > T.wallStick && !up)) { s.wallC = T.wallCoyote; s.vx = -q * (I.x != 0 ? 3 : 0.5); ToAir(s); return; }
            double y0 = s.y; if (MoveY(s, T, L, T.tall)) { Land(s, T, s.y); return; }
            int k = BoxHit(s, L, s.x + q * 0.06, s.y - 0.1, T.half, T.tall - 0.2); if (k < 0) { s.vx = q * (up ? Math.Max(6, s.store) : 2); ToAir(s); return; }
            s.wallB = k; s.dist += y0 - s.y; var b = L.boxes[k];
            if (b[1] > s.y - T.ledgeReach + 0.1) { double vy = s.vy; s.vx = q * (I.x == q || up ? Math.Max(8, s.store) : 0); s.vy = Math.Max(vy, -8); ReachWall(s, I, T, L, q); if (s.st == ST.WALL) s.vx = 0; }
        }
        static void VaultMode(State s, in Input I, Tuning T, Level L)
        {
            double u = Clamp(s.stT / T.vaultTime, 0, 1), a = Clamp(u * 2.1, 0, 1), b = Clamp(u * 1.95 - 0.95, 0, 1); int q = s.wd; s.y = s.y0 + (s.hy - 0.02 - s.y0) * a; s.x = s.x0 + (s.hx + q * 0.34 - s.x0) * b;
            if (u >= 1) { s.y = Math.Min(s.hy, FloorAt(L, s.x)); s.face = q; s.leafOn = -1; Land(s, T, s.y); s.vx = q * Math.Max(T.vaultMin, s.store); }
        }
        static void HangMode(State s, in Input I, Tuning T, Level L)
        {
            s.vx = 0; s.vy = 0; s.x = s.x0; s.store = 0; if (s.stT > 0.35 && !s.twoHands && HandOf(s, 1) < 0 && HandOf(s, 2) < 0) { s.hands[0] = s.hands[1] = 3; s.twoHands = true; } s.hx2 = s.hx + s.wd * 0.3;
            if (s.jbuf > 0 && I.x == -s.wd) { Leap(s, T, -s.wd); return; }
            if ((s.jbuf > 0 || I.x == s.wd || I.y < 0) && s.stT > 0.08) { s.jbuf = 0; s.y0 = s.y; Touch(s, T, ID.WALL + s.wallB); Go(s, ST.VAULT); Grip(s, 1); Emit(s, EV.VAULT, s.hx, s.hy, 0.4); return; }
            if (I.y > 0 || (I.x == -s.wd && s.stT > 0.15)) { s.cool = 0.3; s.coolId = ID.WALL; ToAir(s); }
        }

        // ---- lamps, waves of light, leaves
        static bool HeartAlive(State s, Level L) { for (int i = 0; i < L.foes.Length; i++) if (L.foes[i][0] == 3 && s.fhp[i] > 0) return true; return false; }
        static void Light(State s, Tuning T, Level L)
        {
            double r = WakeRadius(s, T), hx = s.x, hy = s.y - 0.9; s.flashT += DT;
            for (int i = 0; i < L.lamps.Length; i++)
            {
                var p = L.lamps[i]; bool near = Math.Abs(p[0] - hx) < T.lampR && p[1] - s.y < 3.2 && s.y - p[1] < 1.4, last = p[2] != 0;
                if (s.lamp[i] > 0 && s.lamp[i] < 1) s.lamp[i] = Math.Min(1, s.lamp[i] + DT / T.lampTime);
                if (s.lamp[i] == 0 && near && !(last && HeartAlive(s, L)))
                {
                    s.lamp[i] = 0.01; s.wave[i] = T.waveStart; s.waveT[i] = 0; Touch(s, T, ID.LAMP + i); Gain(s, T, 1); Emit(s, EV.LAMP, p[0], p[1], 1);
                    if (last && !s.done) { s.done = true; s.doneN = 0; s.ev |= EV.WIN; }
                }
                else if (s.lamp[i] > 0 && near && s.waveT[i] > T.waveAgain) { s.wave[i] = T.waveStart; s.waveT[i] = 0; }
                if (s.wave[i] >= 0) { s.waveT[i] += DT; s.wave[i] += T.waveV * DT; if (s.wave[i] > T.waveMax) s.wave[i] = -1; } else s.waveT[i] += DT;
            }
            for (int i = 0; i < L.leaves.Length; i++)
            {
                var p = L.leaves[i]; double dx = p[0] - hx, dy = p[1] - hy, hold = 0; int k = (int)p[3];
                if ((k == -1 || T.ruleHeat == 0) && r > 0 && dx * dx + dy * dy < (r + p[2]) * (r + p[2])) hold = T.leafHold;
                if (s.leafOn == i && r > 0) hold = T.leafHold;
                if (s.flashT < T.flashTime) { double fx = p[0] - s.flashX, fy = p[1] - s.flashY; if (fx * fx + fy * fy < T.flashR * T.flashR) hold = T.leafWaveHold; }
                if (k >= 0 && s.wave[k] >= 0) { var q = L.lamps[k]; double ex = p[0] - q[0], ey = p[1] - q[1], e = Math.Sqrt(ex * ex + ey * ey); if (e < s.wave[k] && e > s.wave[k] - T.waveBand) hold = T.leafWaveHold; }
                s.leafT[i] = hold > 0 ? Math.Max(hold, s.leafT[i]) : Math.Max(0, s.leafT[i] - DT); double o = s.leaf[i];
                s.leaf[i] = s.leafT[i] > 0 ? Math.Min(1, o + T.leafOpen * DT) : Math.Max(0, o - T.leafClose * DT); if (o == 0 && s.leaf[i] > 0) Emit(s, EV.LEAF, p[0], p[1], 0.5);
            }
        }

        /// <summary>Advances exactly one sixtieth of a second. The same state and buttons always give the same result.</summary>
        public static void Step(State s, in Input I, Tuning T, Level L)
        {
            s.ev = 0; s.em = 0; s.n++; bool jp = I.jump && !s.pj, sp = I.sword && !s.ps, bp = I.shield && !s.pb, wp = I.swap && !s.pw; s.pj = I.jump; s.ps = I.sword; s.pb = I.shield; s.pw = I.swap; s.jp = jp; s.sp = sp; s.bp = bp;
            if (T.ruleHeat == 0) s.heat = (int)T.heatFixed;
            if (jp) s.jbuf = T.buffer; if (sp) s.sbuf = T.buffer; if (bp) s.bbuf = T.burstBuf;
            if (s.stop > 0) { s.stop--; return; }
            if (!jp) s.jbuf = Math.Max(0, s.jbuf - DT); if (!sp) s.sbuf = Math.Max(0, s.sbuf - DT); if (!bp) s.bbuf = Math.Max(0, s.bbuf - DT);
            s.stT += DT; s.@lock = Math.Max(0, s.@lock - DT); s.cool = Math.Max(0, s.cool - DT); s.coy = Math.Max(0, s.coy - DT); s.wallC = Math.Max(0, s.wallC - DT); s.burstC = Math.Max(0, s.burstC - DT); s.hurtT = Math.Max(0, s.hurtT - DT);
            s.drawT = Math.Min(1, s.drawT + DT / T.drawTime); s.stowT = Math.Min(1, s.stowT + DT / T.stowTime); if (s.done) s.doneN++;
            bool feet = s.st == ST.GROUND || s.st == ST.SLIDE || s.st == ST.RIDE, free = !s.done && s.st != ST.DOWNED && s.st != ST.VAULT;
            if (wp && free && s.hands[0] != 3 && s.hands[1] != 3) { int h = s.hands[0]; s.hands[0] = s.hands[1]; s.hands[1] = h; s.swordHand = 1 - s.swordHand; }
            // the Shield button. With a direction, or off the ground: burst. With Down on the ground: ride. Alone on the ground: hold to guard, or tap to burst forward.
            s.shieldT += DT; if (HandOf(s, 2) >= 0 && s.shieldT > T.shieldRest && s.atk != 4 && !I.shield) Stow(s, 2);
            if (free)
            {
                bool rule = T.ruleBurst != 0;
                if (feet && s.st != ST.RIDE && I.shield && I.y > 0 && s.atk != 4 && (bp || s.shieldT > 0.3) && (Math.Abs(s.vx) > T.slideMin || bp)) { Stow(s, 2); s.shieldT = 0; s.bbuf = 0; if (Math.Abs(s.vx) < T.rideKick) s.vx = (Sgn(s.vx) != 0 ? Sgn(s.vx) : s.face) * T.rideKick; Go(s, ST.RIDE); s.ev |= EV.DRAW; }
                else if (rule && s.bbuf > 0 && s.burst > 0 && s.burstC <= 0 && s.st != ST.BURST && s.st != ST.RIDE && (!feet || I.x != 0 || I.y < 0)) { if (s.atk != 4) StartBurst(s, I, T); }
                else if (bp && feet && s.st == ST.GROUND) s.bHold = 0.001;
                if (!rule && bp && s.st == ST.GROUND && s.atk == 0) s.bHold = 0.001;
                if (s.bHold > 0)
                {
                    s.bHold += DT;
                    if (s.st != ST.GROUND) s.bHold = 0;
                    else if (!I.shield) { bool tap = s.bHold < T.tapTime; s.bHold = 0; if (s.atk == 4) s.atk = 0; if (tap && rule && s.burstC <= 0 && s.st == ST.GROUND) StartBurst(s, I, T); }
                    else if (s.atk == 0) { if (Draw(s, 2) >= 0) { s.atk = 4; s.atkT = 0; s.parryT = 0; } }
                }
                if (s.atk == 4) { s.shieldT = 0; s.atkT += DT; s.parryT += DT; if (!I.shield || s.st != ST.GROUND) { s.atk = 0; s.bHold = 0; } }
                else if (s.st == ST.GROUND && I.shield && I.x == 0 && s.atk == 0 && s.bHold == 0 && s.burstC <= 0 && s.stT > 0.05) s.bHold = T.tapTime;
            }
            ToysStep(s, I, T, L); if (free) FoesAct(s, I, T, L);
            switch (s.st)
            {
                case ST.GROUND: case ST.SLIDE: case ST.RIDE: GroundMode(s, I, T, L); break;
                case ST.AIR: AirMode(s, I, T, L); break;
                case ST.BURST: BurstMode(s, I, T, L); break;
                case ST.WALL: WallMode(s, I, T, L); break;
                case ST.VAULT: VaultMode(s, I, T, L); break;
                case ST.HANG: HangMode(s, I, T, L); break;
                case ST.FOEVINE: case ST.DOWNED: FoesMode(s, I, T, L); break;
                default: ToysMode(s, I, T, L); break;
            }
            if (s.st <= ST.RIDE && s.st != ST.VAULT && s.vy >= 0 && WaterAt(L, s.x, s.y) >= 0) { double w = s.vy; s.falls++; Go(s, ST.WATER); s.obj = WaterAt(L, s.x, s.y); Gain(s, T, -T.dunk); Emit(s, EV.SPLASH, s.x, s.y, w / 20); }
            // heat drains when nothing new has been touched for a while. A fast slide, a ride and anything she hangs from hold it.
            if (T.ruleHeat != 0 && !s.done && s.st != ST.DOWNED && s.st != ST.BURST && !Held(s.st) && !((s.st == ST.SLIDE || s.st == ST.RIDE) && Math.Abs(s.vx) > T.run))
            {
                s.heatT += DT;
                if (s.heatT > T.heatGrace) { if (s.heat > 0) Gain(s, T, -1); s.heatT = T.heatGrace - T.heatDrain; if (s.heat == 0) s.combo = 0; if (s.st == ST.GROUND) s.last = s.last2 = s.last3 = -1; }
            }
            FoesStep(s, I, T, L); CutKnots(s, T, L); Light(s, T, L);
            if (s.st == ST.GROUND) for (int i = s.cp + 1; i < L.checks.Length; i++) if (s.x > L.checks[i][0]) s.cp = i;
            double v = Math.Sqrt(s.vx * s.vx + s.vy * s.vy); if (s.st != ST.VAULT && v > s.top) s.top = v;
        }

#if NO_TOYS
        // Stand-ins until Toys.cs exists. The checker says so and stops at the first toy.
        static void ToysInit(State s, Level L) { }
        static void ToysStep(State s, in Input I, Tuning T, Level L) { }
        static bool ToysCatch(State s, in Input I, Tuning T, Level L) => false;
        static void ToysMode(State s, in Input I, Tuning T, Level L) => ToAir(s);
#endif
#if NO_FOES
        static void FoesInit(State s, Level L) { }
        static void FoesAct(State s, in Input I, Tuning T, Level L) { }
        static void FoesStep(State s, in Input I, Tuning T, Level L) { }
        static void FoesMode(State s, in Input I, Tuning T, Level L) => ToAir(s);
        static void FoesBash(State s, Tuning T, Level L) { }
#endif
    }
#if NO_FOES
    public sealed partial class Tuning { public double cutWind = 9, cutEnd = 0, cutReach = 0; }
#endif
}
