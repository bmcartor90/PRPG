// Writes csharp/Level.cs from level.js.
const G=require('/home/claude/jam/final/sim.js'),L=G.LEVEL,fs=require('fs'); const row=a=>'new double[] { '+a.join(', ')+' }';
let f='',d=''; for(const k in L){ if(typeof L[k][0]==='number'){ f+=`        public double[] ${k};\n`; d+=`            ${k} = ${row(L[k])},\n`; } else { f+=`        public double[][] ${k};\n`; d+=`            ${k} = new[]\n            {\n${L[k].map(r=>'                '+row(r)).join(',\n')}\n            },\n`; } }
fs.writeFileSync(__dirname+'/../../final/csharp/Level.cs',`namespace Lamplight
{
    /// <summary>
    /// A level: plain data, in tiles, y down. floor [x, y] points; boxes [x0, y0, x1, y1, kind] where kind is missing or 0 for rock,
    /// 1 for thorns nobody can hold, 2 and up for briar knot (kind - 2); ropes and lines [x0, y0, x1, y1, sag]; vines [x, y, length];
    /// bows [x, y, length, lean]; hooks [x, y]; water [x0, x1, y]; lamps [x, y, last]; leaves [x, y, half width, lamp, -1 her own light, -2 flash only];
    /// foes [kind, x, y, a, b]; checks [x, y]. Written by /home/claude/jam/ember/final_tools/gen_level.js.
    /// </summary>
    public sealed class Level
    {
${f}
        public static double Kind(double[] box) => box.Length > 4 ? box[4] : 0;

        public static readonly Level Main = new Level
        {
${d}        };
    }
}
`);
