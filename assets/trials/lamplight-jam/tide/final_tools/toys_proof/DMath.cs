using System;

namespace Lamplight
{
    /// <summary>
    /// Sine, cosine, arctangent, exponential and power from plain arithmetic, after Sun's freely distributable fdlibm
    /// (Copyright (C) 1993 by Sun Microsystems, Inc.), which is also what the browser's engine uses.
    /// System.Math calls whatever library the machine has, and those differ in the last digit. These do not: the same
    /// input gives the same bits on every machine, so a recorded run stays true everywhere.
    /// </summary>
    public static class DMath
    {
        static int Hi(double x) => (int)(BitConverter.DoubleToInt64Bits(x) >> 32);
        static uint Lo(double x) => (uint)BitConverter.DoubleToInt64Bits(x);
        static double Make(int hi, uint lo) => BitConverter.Int64BitsToDouble(((long)hi << 32) | lo);
        static double WithHi(double x, int hi) => Make(hi, Lo(x));
        static double ZeroLow(double x) => Make(Hi(x), 0);

        const double
            S1 = -1.66666666666666324348e-01, S2 = 8.33333333332248946124e-03, S3 = -1.98412698298579493134e-04,
            S4 = 2.75573137070700676789e-06, S5 = -2.50507602534068634195e-08, S6 = 1.58969099521155010221e-10,
            C1 = 4.16666666666666019037e-02, C2 = -1.38888888888741095749e-03, C3 = 2.48015872894767294178e-05,
            C4 = -2.75573143513906633035e-07, C5 = 2.08757232129817482790e-09, C6 = -1.13596475577881948265e-11,
            InvPio2 = 6.36619772367581382433e-01, Pio2_1 = 1.57079632673412561417e+00, Pio2_1t = 6.07710050650619224932e-11,
            Pio2_2 = 6.07710050630396597660e-11, Pio2_2t = 2.02226624879595063154e-21, Pio2_3 = 2.02226624871116645580e-21, Pio2_3t = 8.47842766036889956997e-32;

        static double KSin(double x, double y, bool hasY)
        {
            int ix = Hi(x) & 0x7fffffff;
            if (ix < 0x3e400000) { if ((int)x == 0) return x; }
            double z = x * x, v = z * x, r = S2 + z * (S3 + z * (S4 + z * (S5 + z * S6)));
            return hasY ? x - ((z * (0.5 * y - v * r) - y) - v * S1) : x + v * (S1 + z * r);
        }
        static double KCos(double x, double y)
        {
            int ix = Hi(x) & 0x7fffffff;
            if (ix < 0x3e400000) { if ((int)x == 0) return 1.0; }
            double z = x * x, r = z * (C1 + z * (C2 + z * (C3 + z * (C4 + z * (C5 + z * C6)))));
            if (ix < 0x3FD33333) return 1.0 - (0.5 * z - (z * r - x * y));
            double qx = ix > 0x3fe90000 ? 0.28125 : Make(ix - 0x00200000, 0), iz = 0.5 * z - qx, a = 1.0 - qx;
            return a - (iz - (z * r - x * y));
        }
        // x minus a whole number of quarter turns, in two parts. Good up to about 1.6 million radians, far past anything here.
        static int Rem(double x, out double y0, out double y1)
        {
            int hx = Hi(x), ix = hx & 0x7fffffff; double z, w, t, r, fn; int n;
            if (ix <= 0x3fe921fb) { y0 = x; y1 = 0; return 0; }
            if (ix < 0x4002d97c)
            {
                if (hx > 0) { z = x - Pio2_1; if (ix != 0x3ff921fb) { y0 = z - Pio2_1t; y1 = (z - y0) - Pio2_1t; } else { z -= Pio2_2; y0 = z - Pio2_2t; y1 = (z - y0) - Pio2_2t; } return 1; }
                z = x + Pio2_1; if (ix != 0x3ff921fb) { y0 = z + Pio2_1t; y1 = (z - y0) + Pio2_1t; } else { z += Pio2_2; y0 = z + Pio2_2t; y1 = (z - y0) + Pio2_2t; }
                return -1;
            }
            if (ix > 0x413921fb) throw new ArgumentOutOfRangeException(nameof(x));
            t = Math.Abs(x); n = (int)(t * InvPio2 + 0.5); fn = n; r = t - fn * Pio2_1; w = fn * Pio2_1t;
            int j = ix >> 20; y0 = r - w; int i = j - ((Hi(y0) >> 20) & 0x7ff);
            if (i > 16)
            {
                t = r; w = fn * Pio2_2; r = t - w; w = fn * Pio2_2t - ((t - r) - w); y0 = r - w; i = j - ((Hi(y0) >> 20) & 0x7ff);
                if (i > 49) { t = r; w = fn * Pio2_3; r = t - w; w = fn * Pio2_3t - ((t - r) - w); y0 = r - w; }
            }
            y1 = (r - y0) - w;
            if (hx < 0) { y0 = -y0; y1 = -y1; return -n; }
            return n;
        }
        public static double Sin(double x)
        {
            int ix = Hi(x) & 0x7fffffff;
            if (ix <= 0x3fe921fb) return KSin(x, 0, false);
            if (ix >= 0x7ff00000) return double.NaN;
            int n = Rem(x, out double a, out double b);
            switch (n & 3) { case 0: return KSin(a, b, true); case 1: return KCos(a, b); case 2: return -KSin(a, b, true); default: return -KCos(a, b); }
        }
        public static double Cos(double x)
        {
            int ix = Hi(x) & 0x7fffffff;
            if (ix <= 0x3fe921fb) return KCos(x, 0);
            if (ix >= 0x7ff00000) return double.NaN;
            int n = Rem(x, out double a, out double b);
            switch (n & 3) { case 0: return KCos(a, b); case 1: return -KSin(a, b, true); case 2: return -KCos(a, b); default: return KSin(a, b, true); }
        }

        static readonly double[] AtanHi = { 4.63647609000806093515e-01, 7.85398163397448278999e-01, 9.82793723247329054082e-01, 1.57079632679489655800e+00 };
        static readonly double[] AtanLo = { 2.26987774529616870924e-17, 3.06161699786838301793e-17, 1.39033110312309984516e-17, 6.12323399573676603587e-17 };
        static readonly double[] AT = { 3.33333333333329318027e-01, -1.99999999998764832476e-01, 1.42857142725034663711e-01, -1.11111104054623557880e-01, 9.09088713343650656196e-02, -7.69187620504482999495e-02, 6.66107313738753120669e-02, -5.83357013379057348645e-02, 4.97687799461593236017e-02, -3.65315727442169155270e-02, 1.62858201153657823623e-02 };
        public static double Atan(double x)
        {
            int hx = Hi(x), ix = hx & 0x7fffffff, id;
            if (ix >= 0x44100000) { if (double.IsNaN(x)) return x; return hx > 0 ? AtanHi[3] + AtanLo[3] : -AtanHi[3] - AtanLo[3]; }
            if (ix < 0x3fdc0000) { if (ix < 0x3e400000) return x; id = -1; }
            else
            {
                x = Math.Abs(x);
                if (ix < 0x3ff30000) { if (ix < 0x3fe60000) { id = 0; x = (2.0 * x - 1.0) / (2.0 + x); } else { id = 1; x = (x - 1.0) / (x + 1.0); } }
                else if (ix < 0x40038000) { id = 2; x = (x - 1.5) / (1.0 + 1.5 * x); }
                else { id = 3; x = -1.0 / x; }
            }
            double z = x * x, w = z * z;
            double s1 = z * (AT[0] + w * (AT[2] + w * (AT[4] + w * (AT[6] + w * (AT[8] + w * AT[10])))));
            double s2 = w * (AT[1] + w * (AT[3] + w * (AT[5] + w * (AT[7] + w * AT[9]))));
            if (id < 0) return x - x * (s1 + s2);
            z = AtanHi[id] - ((x * (s1 + s2) - AtanLo[id]) - x);
            return hx < 0 ? -z : z;
        }
        public static double Atan2(double y, double x)
        {
            const double Pi = 3.1415926535897931160E+00, PiLo = 1.2246467991473531772E-16, Tiny = 1.0e-300, Pi_2 = 1.5707963267948965580E+00, Pi_4 = 7.8539816339744827900E-01;
            if (double.IsNaN(x) || double.IsNaN(y)) return double.NaN;
            int hx = Hi(x), ix = hx & 0x7fffffff, hy = Hi(y), iy = hy & 0x7fffffff; uint lx = Lo(x), ly = Lo(y);
            if (hx == 0x3ff00000 && lx == 0) return Atan(y);
            int m = ((hy >> 31) & 1) | ((hx >> 30) & 2);
            if ((iy | (int)ly) == 0) switch (m) { case 0: case 1: return y; case 2: return Pi + Tiny; default: return -Pi - Tiny; }
            if ((ix | (int)lx) == 0) return hy < 0 ? -Pi_2 - Tiny : Pi_2 + Tiny;
            if (ix == 0x7ff00000)
            {
                if (iy == 0x7ff00000) switch (m) { case 0: return Pi_4; case 1: return -Pi_4; case 2: return 3.0 * Pi_4; default: return -3.0 * Pi_4; }
                switch (m) { case 0: return 0.0; case 1: return -0.0; case 2: return Pi; default: return -Pi; }
            }
            if (iy == 0x7ff00000) return hy < 0 ? -Pi_2 : Pi_2;
            double z; int k = (iy - ix) >> 20;
            if (k > 60) { z = Pi_2 + 0.5 * PiLo; m &= 1; } else if (hx < 0 && k < -60) z = 0.0; else z = Atan(Math.Abs(y / x));
            switch (m) { case 0: return z; case 1: return -z; case 2: return Pi - (z - PiLo); default: return (z - PiLo) - Pi; }
        }

        public static double Exp(double x)
        {
            const double Ln2Hi = 6.93147180369123816490e-01, Ln2Lo = 1.90821492927058770002e-10, InvLn2 = 1.44269504088896338700e+00,
                P1 = 1.66666666666666019037e-01, P2 = -2.77777777770155933842e-03, P3 = 6.61375632143793436117e-05, P4 = -1.65339022054652515390e-06, P5 = 4.13813679705723846039e-08;
            int hx = Hi(x) & 0x7fffffff; bool neg = x < 0; double hi = 0, lo = 0, c, t, y; int k = 0;
            if (hx >= 0x40862E42) { if (double.IsNaN(x)) return x; if (x > 7.09782712893383973096e+02) return double.PositiveInfinity; if (x < -7.45133219101941108420e+02) return 0; }
            if (hx > 0x3fd62e42)
            {
                if (hx < 0x3FF0A2B2) { if (x == 1.0) return Math.E; hi = x - (neg ? -Ln2Hi : Ln2Hi); lo = neg ? -Ln2Lo : Ln2Lo; k = neg ? -1 : 1; }
                else { k = (int)(InvLn2 * x + (neg ? -0.5 : 0.5)); t = k; hi = x - t * Ln2Hi; lo = t * Ln2Lo; }
                x = hi - lo;
            }
            else if (hx < 0x3e300000) return 1.0 + x;
            t = x * x; double twopk = k >= -1021 ? Make(0x3ff00000 + (int)((uint)k << 20), 0) : Make(0x3ff00000 + (int)((uint)(k + 1000) << 20), 0);
            c = x - t * (P1 + t * (P2 + t * (P3 + t * (P4 + t * P5))));
            if (k == 0) return 1.0 - ((x * c) / (c - 2.0) - x);
            y = 1.0 - ((lo - (x * c) / (2.0 - c)) - hi);
            if (k >= -1021) return k == 1024 ? y * 2.0 * 8.98846567431158e307 : y * twopk;
            return y * twopk * 9.33263618503218878990e-302;
        }

        /// <summary>x to the power y, for x of 0 or more.</summary>
        public static double Pow(double x, double y)
        {
            const double
                DpH1 = 5.84962487220764160156e-01, DpL1 = 1.35003920212974897128e-08,
                L1 = 5.99999999999994648725e-01, L2 = 4.28571428578550184252e-01, L3 = 3.33333329818377432918e-01, L4 = 2.72728123808534006489e-01, L5 = 2.30660745775561754067e-01, L6 = 2.06975017800338417784e-01,
                P1 = 1.66666666666666019037e-01, P2 = -2.77777777770155933842e-03, P3 = 6.61375632143793436117e-05, P4 = -1.65339022054652515390e-06, P5 = 4.13813679705723846039e-08,
                Lg2 = 6.93147180559945286227e-01, Lg2H = 6.93147182464599609375e-01, Lg2L = -1.90465429995776804525e-09, Ovt = 8.0085662595372944372e-0017,
                Cp = 9.61796693925975554329e-01, CpH = 9.61796700954437255859e-01, CpL = -7.02846165095275826516e-09;
            if (y == 0) return 1; if (x == 1) return 1; if (x < 0 || double.IsNaN(x) || double.IsNaN(y)) return double.NaN; if (x == 0) return y > 0 ? 0 : double.PositiveInfinity; if (y == 1) return x; if (y == 2) return x * x;
            int ix = Hi(x), n = 0, j, k, i; double ax = x;
            if (ix < 0x00100000) { ax *= 9007199254740992.0; n -= 53; ix = Hi(ax); }
            n += (ix >> 20) - 0x3ff; j = ix & 0x000fffff; ix = j | 0x3ff00000;
            if (j <= 0x3988E) k = 0; else if (j < 0xBB67A) k = 1; else { k = 0; n += 1; ix -= 0x00100000; }
            ax = WithHi(ax, ix); double bp = k == 0 ? 1.0 : 1.5;
            double u = ax - bp, v = 1.0 / (ax + bp), ss = u * v, sH = ZeroLow(ss), tH = Make(((ix >> 1) | 0x20000000) + 0x00080000 + (k << 18), 0), tL = ax - (tH - bp), sL = v * ((u - sH * tH) - sH * tL);
            double s2 = ss * ss, r = s2 * s2 * (L1 + s2 * (L2 + s2 * (L3 + s2 * (L4 + s2 * (L5 + s2 * L6)))));
            r += sL * (sH + ss); s2 = sH * sH; tH = ZeroLow(3.0 + s2 + r); tL = r - ((tH - 3.0) - s2);
            u = sH * tH; v = sL * tH + tL * ss; double pH = ZeroLow(u + v), pL = v - (pH - u);
            double zH = CpH * pH, zL = CpL * pH + pL * Cp + (k == 1 ? DpL1 : 0.0), t = n, dpH = k == 1 ? DpH1 : 0.0;
            double t1 = ZeroLow(((zH + zL) + dpH) + t), t2 = zL - (((t1 - t) - dpH) - zH);
            double y1 = ZeroLow(y); pL = (y - y1) * t1 + y * t2; pH = y1 * t1; double z = pL + pH; j = Hi(z); i = (int)Lo(z);
            if (j >= 0x40900000) { if (((j - 0x40900000) | i) != 0) return double.PositiveInfinity; if (pL + Ovt > z - pH) return double.PositiveInfinity; }
            else if ((j & 0x7fffffff) >= 0x4090cc00) return 0;
            i = j & 0x7fffffff; k = (i >> 20) - 0x3ff; n = 0;
            if (i > 0x3fe00000)
            {
                n = j + (0x00100000 >> (k + 1)); k = ((n & 0x7fffffff) >> 20) - 0x3ff; t = Make(n & ~(0x000fffff >> k), 0);
                n = ((n & 0x000fffff) | 0x00100000) >> (20 - k); if (j < 0) n = -n; pH -= t;
            }
            t = ZeroLow(pL + pH); u = t * Lg2H; v = (pL - (t - pH)) * Lg2 + t * Lg2L; z = u + v; double w = v - (z - u);
            t = z * z; t1 = z - t * (P1 + t * (P2 + t * (P3 + t * (P4 + t * P5)))); r = (z * t1) / (t1 - 2.0) - (w + z * w); z = 1.0 - (r - z);
            j = Hi(z) + (int)((uint)n << 20); if ((j >> 20) <= 0) return z * Math.Pow(2, n); return WithHi(z, j);
        }
    }
}
