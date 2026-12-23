using System;

// LAMPLIGHT in plain C#. No Unity. Field names are the JavaScript ones, so the two versions can be read side by side
// and Program.cs can compare every number. Written by /home/claude/jam/ember/final_tools/gen_state.js.
namespace Lamplight
{
    /// <summary>Modes she can be in.</summary>
    public static class ST
    {
        public const int GROUND = 0, AIR = 1, SLIDE = 2, BURST = 3, WALL = 4, VAULT = 5, HANG = 6, RIDE = 7, ROPE = 8, VINE = 9, LINE = 10, BOW = 11, HOOK = 12, FOEVINE = 13, WATER = 14, DOWNED = 15, WIN = 16;
    }

    /// <summary>What happened in this step, as bits.</summary>
    public static class EV
    {
        public const int JUMP = 1, LAND = 2, BURST = 4, LEAP = 8, CATCH = 16, FLING = 32, CUT = 64, HIT = 128, HURT = 256, BOUNCE = 512, HEAT = 1024, COOL = 2048, LAMP = 4096, LEAF = 8192, DRAW = 16384, STOW = 32768, SPLASH = 65536, SKID = 131072, VAULT = 262144, BITE = 524288, HOGCHARGE = 1048576, HEARTHIT = 2097152, WIN = 4194304, LAUNCH = 8388608, BLOCK = 16777216, BASH = 33554432, CLANG = 67108864, TURNGOLD = 134217728, KNOT = 268435456;
    }

    /// <summary>First id of each kind of thing she can touch.</summary>
    public static class ID
    {
        public const int WALL = 0, ROPE = 100, VINE = 200, LINE = 300, BOW = 400, HOOK = 500, FOE = 600, LAMP = 700, LEAF = 800, KNOT = 900;
    }

    /// <summary>Array sizes.</summary>
    public static class MAX
    {
        public const int LAMP = 8, LEAF = 24, ROPE = 4, VINE = 8, LINE = 3, BOW = 4, HOOK = 12, FOE = 16, KNOT = 8, RN = 24, VN = 14;
    }

    /// <summary>The buttons, read once per step. x and y are -1, 0 or 1; y 1 is down.</summary>
    public struct Input
    {
        public int x, y;
        public bool jump, sword, shield, swap;
    }

    /// <summary>The whole game at one moment: numbers, booleans and fixed arrays. A copy shares nothing with the original.</summary>
    public sealed class State
    {
        public int n;
        public double x;
        public double y;
        public double vx;
        public double vy;
        public int face;
        public int st;
        public double stT;
        public double dist;
        public double slope;
        public double turnT;
        public bool low;
        public bool pj;
        public bool ps;
        public bool pb;
        public bool pw;
        public bool jp;
        public bool sp;
        public bool bp;
        public double jbuf;
        public double sbuf;
        public double bbuf;
        public double bHold;
        public bool cut;
        public double coy;
        public double @lock;
        public double gT;
        public double cool;
        public int coolId;
        public double store;
        public int wd;
        public double wallC;
        public int wallB;
        public int wallId;
        public int wallN;
        public double x0;
        public double y0;
        public int leafOn;
        public readonly int[] hands = new int[2];
        public int swordHand;
        public double drawT;
        public int drawHand;
        public int drawItem;
        public double stowT;
        public int stowHand;
        public int stowItem;
        public double shieldT;
        public double hx;
        public double hy;
        public double hx2;
        public double hy2;
        public bool twoHands;
        public double bodyA;
        public double bodyW;
        public int obj;
        public double R;
        public double th;
        public double om;
        public double load;
        public int atk;
        public double atkT;
        public int atkN;
        public double hurtT;
        public double parryT;
        public int stop;
        public int burst;
        public double bdx;
        public double bdy;
        public double burstV;
        public double burstT;
        public double burstC;
        public double flashT;
        public double flashX;
        public double flashY;
        public int heat;
        public double heatT;
        public int combo;
        public int bestCombo;
        public int touches;
        public int last;
        public int last2;
        public int last3;
        public int ev;
        public double ex;
        public double ey;
        public double em;
        public bool done;
        public int doneN;
        public int cp;
        public double top;
        public int falls;
        public int hits;
        public readonly int[] knot = new int[8];
        public readonly double[] lamp = new double[8];
        public readonly double[] wave = new double[8];
        public readonly double[] waveT = new double[8];
        public readonly double[] leaf = new double[24];
        public readonly double[] leafT = new double[24];
        public readonly double[] ropeD = new double[96];
        public readonly double[] ropeV = new double[96];
        public readonly double[] lineD = new double[72];
        public readonly double[] lineV = new double[72];
        public readonly double[] vineX = new double[112];
        public readonly double[] vineY = new double[112];
        public readonly double[] vinePX = new double[112];
        public readonly double[] vinePY = new double[112];
        public readonly double[] vineTh = new double[8];
        public readonly double[] vineOm = new double[8];
        public readonly double[] bowTh = new double[4];
        public readonly double[] bowOm = new double[4];
        public readonly double[] hookTh = new double[12];
        public readonly double[] hookOm = new double[12];
        public readonly int[] fk = new int[16];
        public readonly double[] ft = new double[16];
        public readonly double[] fx = new double[16];
        public readonly double[] fy = new double[16];
        public readonly double[] fvx = new double[16];
        public readonly double[] fvy = new double[16];
        public readonly double[] fhp = new double[16];
        public bool armed;   // from toys.js
        public double hvx;   // from toys.js
        public double hvy;   // from toys.js
        public double blockT;   // from toys.js
        public double aim;   // from toys.js
        public double cameIn;   // from toys.js
        public readonly double[] fd = new double[16];   // from foes.js
        public readonly double[] fax = new double[16];   // from foes.js
        public readonly double[] fay = new double[16];   // from foes.js
        public readonly double[] flen = new double[16];   // from foes.js
        public double inv;   // from foes.js
        public int atkMask;   // from foes.js
        public int atkHits;   // from foes.js
        public double lungeC;   // from foes.js
        public int parried;   // from foes.js
        public int kills;   // from foes.js

        /// <summary>Copies every value into another state, without allocating.</summary>
        public void CopyTo(State b)
        {
            b.n = n;
            b.x = x;
            b.y = y;
            b.vx = vx;
            b.vy = vy;
            b.face = face;
            b.st = st;
            b.stT = stT;
            b.dist = dist;
            b.slope = slope;
            b.turnT = turnT;
            b.low = low;
            b.pj = pj;
            b.ps = ps;
            b.pb = pb;
            b.pw = pw;
            b.jp = jp;
            b.sp = sp;
            b.bp = bp;
            b.jbuf = jbuf;
            b.sbuf = sbuf;
            b.bbuf = bbuf;
            b.bHold = bHold;
            b.cut = cut;
            b.coy = coy;
            b.@lock = @lock;
            b.gT = gT;
            b.cool = cool;
            b.coolId = coolId;
            b.store = store;
            b.wd = wd;
            b.wallC = wallC;
            b.wallB = wallB;
            b.wallId = wallId;
            b.wallN = wallN;
            b.x0 = x0;
            b.y0 = y0;
            b.leafOn = leafOn;
            Array.Copy(hands, b.hands, 2);
            b.swordHand = swordHand;
            b.drawT = drawT;
            b.drawHand = drawHand;
            b.drawItem = drawItem;
            b.stowT = stowT;
            b.stowHand = stowHand;
            b.stowItem = stowItem;
            b.shieldT = shieldT;
            b.hx = hx;
            b.hy = hy;
            b.hx2 = hx2;
            b.hy2 = hy2;
            b.twoHands = twoHands;
            b.bodyA = bodyA;
            b.bodyW = bodyW;
            b.obj = obj;
            b.R = R;
            b.th = th;
            b.om = om;
            b.load = load;
            b.atk = atk;
            b.atkT = atkT;
            b.atkN = atkN;
            b.hurtT = hurtT;
            b.parryT = parryT;
            b.stop = stop;
            b.burst = burst;
            b.bdx = bdx;
            b.bdy = bdy;
            b.burstV = burstV;
            b.burstT = burstT;
            b.burstC = burstC;
            b.flashT = flashT;
            b.flashX = flashX;
            b.flashY = flashY;
            b.heat = heat;
            b.heatT = heatT;
            b.combo = combo;
            b.bestCombo = bestCombo;
            b.touches = touches;
            b.last = last;
            b.last2 = last2;
            b.last3 = last3;
            b.ev = ev;
            b.ex = ex;
            b.ey = ey;
            b.em = em;
            b.done = done;
            b.doneN = doneN;
            b.cp = cp;
            b.top = top;
            b.falls = falls;
            b.hits = hits;
            Array.Copy(knot, b.knot, 8);
            Array.Copy(lamp, b.lamp, 8);
            Array.Copy(wave, b.wave, 8);
            Array.Copy(waveT, b.waveT, 8);
            Array.Copy(leaf, b.leaf, 24);
            Array.Copy(leafT, b.leafT, 24);
            Array.Copy(ropeD, b.ropeD, 96);
            Array.Copy(ropeV, b.ropeV, 96);
            Array.Copy(lineD, b.lineD, 72);
            Array.Copy(lineV, b.lineV, 72);
            Array.Copy(vineX, b.vineX, 112);
            Array.Copy(vineY, b.vineY, 112);
            Array.Copy(vinePX, b.vinePX, 112);
            Array.Copy(vinePY, b.vinePY, 112);
            Array.Copy(vineTh, b.vineTh, 8);
            Array.Copy(vineOm, b.vineOm, 8);
            Array.Copy(bowTh, b.bowTh, 4);
            Array.Copy(bowOm, b.bowOm, 4);
            Array.Copy(hookTh, b.hookTh, 12);
            Array.Copy(hookOm, b.hookOm, 12);
            Array.Copy(fk, b.fk, 16);
            Array.Copy(ft, b.ft, 16);
            Array.Copy(fx, b.fx, 16);
            Array.Copy(fy, b.fy, 16);
            Array.Copy(fvx, b.fvx, 16);
            Array.Copy(fvy, b.fvy, 16);
            Array.Copy(fhp, b.fhp, 16);
            b.armed = armed;
            b.hvx = hvx;
            b.hvy = hvy;
            b.blockT = blockT;
            b.aim = aim;
            b.cameIn = cameIn;
            Array.Copy(fd, b.fd, 16);
            Array.Copy(fax, b.fax, 16);
            Array.Copy(fay, b.fay, 16);
            Array.Copy(flen, b.flen, 16);
            b.inv = inv;
            b.atkMask = atkMask;
            b.atkHits = atkHits;
            b.lungeC = lungeC;
            b.parried = parried;
            b.kills = kills;
        }
    }
}
