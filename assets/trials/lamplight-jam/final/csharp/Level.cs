namespace Lamplight
{
    /// <summary>
    /// A level: plain data, in tiles, y down. floor [x, y] points; boxes [x0, y0, x1, y1, kind] where kind is missing or 0 for rock,
    /// 1 for thorns nobody can hold, 2 and up for briar knot (kind - 2); ropes and lines [x0, y0, x1, y1, sag]; vines [x, y, length];
    /// bows [x, y, length, lean]; hooks [x, y]; water [x0, x1, y]; lamps [x, y, last]; leaves [x, y, half width, lamp, -1 her own light, -2 flash only];
    /// foes [kind, x, y, a, b]; checks [x, y]. Written by /home/claude/jam/ember/final_tools/gen_level.js.
    /// </summary>
    public sealed class Level
    {
        public double[] start;
        public double[] bounds;
        public double[][] floor;
        public double[][] boxes;
        public double[][] ropes;
        public double[][] vines;
        public double[][] lines;
        public double[][] bows;
        public double[][] hooks;
        public double[][] water;
        public double[][] lamps;
        public double[][] leaves;
        public double[][] foes;
        public double[][] checks;

        public static double Kind(double[] box) => box.Length > 4 ? box[4] : 0;

        public static readonly Level Main = new Level
        {
            start = new double[] { 1.5, 10 },
            bounds = new double[] { -2, -60, 527, 20 },
            floor = new[]
            {
                new double[] { -4, 10 },
                new double[] { 18, 10 },
                new double[] { 27, 14.4 },
                new double[] { 32, 14.4 },
                new double[] { 32, 20 },
                new double[] { 48, 20 },
                new double[] { 48, 12 },
                new double[] { 58, 12 },
                new double[] { 58, 19 },
                new double[] { 68.6, 19 },
                new double[] { 68.6, 3.6 },
                new double[] { 81.6, 3.6 },
                new double[] { 81.6, 12.6 },
                new double[] { 110, 12.6 },
                new double[] { 110, 4.5 },
                new double[] { 118, 4.5 },
                new double[] { 118, 14.5 },
                new double[] { 146, 14.5 },
                new double[] { 146, -6 },
                new double[] { 182, -6 },
                new double[] { 190, -6 },
                new double[] { 190, 3 },
                new double[] { 201, 3 },
                new double[] { 201, -14.6 },
                new double[] { 216, -14.6 },
                new double[] { 240, -1.6 },
                new double[] { 245, -1.6 },
                new double[] { 251, -4 },
                new double[] { 251, 2.4 },
                new double[] { 262, 2.4 },
                new double[] { 262, -16.1 },
                new double[] { 274, -16.1 },
                new double[] { 274, -4.1 },
                new double[] { 302, -4.1 },
                new double[] { 302, -23.6 },
                new double[] { 312, -23.6 },
                new double[] { 312, -12.6 },
                new double[] { 358, -12.6 },
                new double[] { 358, -33.6 },
                new double[] { 378, -33.6 },
                new double[] { 378, -23.6 },
                new double[] { 402, -23.6 },
                new double[] { 402, -33.6 },
                new double[] { 406, -33.6 },
                new double[] { 436, -16.6 },
                new double[] { 441, -16.6 },
                new double[] { 448, -19.6 },
                new double[] { 448, -13.6 },
                new double[] { 464, -13.6 },
                new double[] { 464, -25.6 },
                new double[] { 475, -25.6 },
                new double[] { 475, -16.6 },
                new double[] { 497, -16.6 },
                new double[] { 497, -31.6 },
                new double[] { 531, -31.6 }
            },
            boxes = new[]
            {
                new double[] { -4, -20, -1.5, 30 },
                new double[] { 30.6, 14.42, 32, 26.4 },
                new double[] { 48, 12, 49.4, 26 },
                new double[] { 56.6, 12.02, 58, 24 },
                new double[] { 68.6, 3.6, 70, 20.6 },
                new double[] { 80.2, 3.62, 81.6, 15.6 },
                new double[] { 110, 4.5, 111.4, 18.5 },
                new double[] { 116.6, 4.52, 118, 16.5 },
                new double[] { 146, -6, 147.4, 16 },
                new double[] { 163.2, -12.2, 164.4, -6, 2 },
                new double[] { 157, -20, 161, -12.4 },
                new double[] { 188.6, -5.98, 190, 6 },
                new double[] { 191.5, -27, 195.5, -19 },
                new double[] { 201, -14.6, 202.4, 4.4 },
                new double[] { 208, -20.8, 209.2, -14.6, 3 },
                new double[] { 249.6, -3.13, 251, 6.85 },
                new double[] { 242.6, -7.1, 243.8, -1.6, 4 },
                new double[] { 253.3, -28.6, 255.4, -8.9 },
                new double[] { 262, -16.1, 263.4, 3.9 },
                new double[] { 266.6, -22.3, 267.8, -16.1, 5 },
                new double[] { 272.6, -16.08, 274, -2.1 },
                new double[] { 302, -23.6, 303.4, -1.6 },
                new double[] { 310.6, -23.58, 312, -11.6 },
                new double[] { 325, -25.2, 326.4, -9.6 },
                new double[] { 336.4, -29.6, 338, -9.6 },
                new double[] { 329.6, -43.6, 333.6, -36.6 },
                new double[] { 358, -33.6, 359.4, -9.6 },
                new double[] { 376.6, -33.58, 378, -21.6 },
                new double[] { 402, -33.6, 403.4, -19.6 },
                new double[] { 446.6, -18.73, 448, -8.75 },
                new double[] { 464, -25.6, 465.4, -11.6 },
                new double[] { 473.6, -25.58, 475, -13.6 },
                new double[] { 484, -44.6, 488, -38 },
                new double[] { 497, -31.6, 498.4, -15.6 },
                new double[] { 503, -37.8, 504.2, -31.6, 6 },
                new double[] { 518.4, -91.6, 529, -29.6, 1 }
            },
            ropes = new[]
            {
                new double[] { 58, 12.4, 68.6, 12.4, 0.35 },
                new double[] { 190, -5.6, 201, -5.6, 0.35 },
                new double[] { 326.4, -24.6, 336.4, -24.6, 0.35 }
            },
            vines = new[]
            {
                new double[] { 122.6, -3.5, 6.8 },
                new double[] { 130, -5.9, 7 },
                new double[] { 353.6, -41.6, 7 },
                new double[] { 456, -30.6, 7 }
            },
            lines = new[]
            {
                new double[] { 279.5, -21.9, 299, -23.7, 0.5 }
            },
            bows = new[]
            {
                new double[] { 271.5, -16.1, 4.7, 0.06 }
            },
            hooks = new[]
            {
                new double[] { 136.6, -6.3 },
                new double[] { 142, -8.9 },
                new double[] { 342.8, -34.5 },
                new double[] { 348.2, -35.7 }
            },
            water = new[]
            {
                new double[] { 32, 48, 16.6 },
                new double[] { 58, 68.6, 15.4 },
                new double[] { 81.6, 110, 8.6 },
                new double[] { 118, 146, 10.5 },
                new double[] { 190, 201, -0.6 },
                new double[] { 251, 262, -0.6 },
                new double[] { 274, 302, -8.1 },
                new double[] { 312, 358, -16.6 },
                new double[] { 378, 402, -27.1 },
                new double[] { 448, 464, -16.2 },
                new double[] { 475, 497, -20.6 }
            },
            lamps = new[]
            {
                new double[] { 9, 10, 0 },
                new double[] { 76.6, 3.6, 0 },
                new double[] { 307, -23.6, 0 },
                new double[] { 470, -25.6, 0 },
                new double[] { 517, -31.6, 1 }
            },
            leaves = new[]
            {
                new double[] { 36.8, 13.5, 2.2, -1 },
                new double[] { 42.6, 12.7, 2.4, -1 },
                new double[] { 86, 3.1, 1.6, 1 },
                new double[] { 91.2, 2.8, 1.6, 1 },
                new double[] { 96.4, 2.8, 1.6, 1 },
                new double[] { 101.6, 3, 1.6, 1 },
                new double[] { 106.2, 3.4, 1.6, 1 },
                new double[] { 315.4, -24.2, 1.4, 2 },
                new double[] { 320.3, -24.7, 1.7, 2 },
                new double[] { 390.8, -34.4, 2.3, -2 },
                new double[] { 478.6, -26.2, 1.3, 3 },
                new double[] { 482.9, -27.2, 1.6, 3 },
                new double[] { 488.2, -28.8, 1.5, 3 },
                new double[] { 493.2, -30.3, 1.4, 3 }
            },
            foes = new[]
            {
                new double[] { 1, 159, -12.4, 2, 1 },
                new double[] { 2, 174, -6, 165, 181 },
                new double[] { 1, 193.5, -19, 2, 1 },
                new double[] { 1, 331.6, -36.6, 2, 1 },
                new double[] { 2, 370, -33.6, 364, 376 },
                new double[] { 1, 486, -38, 2, 1 },
                new double[] { 3, 517, -33.8, 0, 0 }
            },
            checks = new[]
            {
                new double[] { 1.5, 10 },
                new double[] { 50, 12 },
                new double[] { 70.6, 3.6 },
                new double[] { 112, 4.5 },
                new double[] { 148, -6 },
                new double[] { 183, -6 },
                new double[] { 213, -14.6 },
                new double[] { 264, -16.1 },
                new double[] { 304, -23.6 },
                new double[] { 360, -33.6 },
                new double[] { 466, -25.6 },
                new double[] { 499, -31.6 }
            },
        };
    }
}
