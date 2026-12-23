// Writes csharp/State.cs from the live JavaScript state and constants, so names, sizes and starting values cannot drift.
const G=require('/home/claude/jam/final/sim.js'),L=G.LEVEL,s=G.makeState(L),fs=require('fs');
const INT=new Set('n face st wd wallB wallId wallN leafOn coolId swordHand drawHand drawItem stowHand stowItem obj atk atkN stop burst heat combo bestCombo touches last last2 last3 ev doneN cp falls hits atkMask atkHits parried kills lastKind'.split(' ')), IARR=new Set(['hands','fk','knot']);
const KW=new Set(['lock','base','out','in','ref']); const nm=k=>(KW.has(k)?'@':'')+k; let f='',o='';
const extra=G.FIELDS.map(q=>q[0]);
for(const k in s){ const v=s[k], own=extra.includes(k)?'   // from '+(fs.readFileSync(__dirname+'/../../final/toys.js','utf8').includes("['"+k+"'")?'toys.js':'foes.js'):''; if(Array.isArray(v)) f+=`        public readonly ${IARR.has(k)?'int':'double'}[] ${nm(k)} = new ${IARR.has(k)?'int':'double'}[${v.length}];${own}\n`; else if(typeof v==='boolean') f+=`        public bool ${nm(k)};${own}\n`; else f+=`        public ${INT.has(k)?'int':'double'} ${nm(k)};${own}\n`; }
const C=(name,obj)=>`    public static class ${name}\n    {\n        public const int ${Object.keys(obj).map(k=>k+' = '+obj[k]).join(', ')};\n    }\n`;
fs.writeFileSync(__dirname+'/../../final/csharp/State.cs',`using System;

// LAMPLIGHT in plain C#. No Unity. Field names are the JavaScript ones, so the two versions can be read side by side
// and Program.cs can compare every number. Written by /home/claude/jam/ember/final_tools/gen_state.js.
namespace Lamplight
{
    /// <summary>Modes she can be in.</summary>
${C('ST',G.ST)}
    /// <summary>What happened in this step, as bits.</summary>
${C('EV',G.EV)}
    /// <summary>First id of each kind of thing she can touch.</summary>
${C('ID',G.ID)}
    /// <summary>Array sizes.</summary>
${C('MAX',G.MAX)}
    /// <summary>The buttons, read once per step. x and y are -1, 0 or 1; y 1 is down.</summary>
    public struct Input
    {
        public int x, y;
        public bool jump, sword, shield, swap;
    }

    /// <summary>The whole game at one moment: numbers, booleans and fixed arrays. A copy shares nothing with the original.</summary>
    public sealed class State
    {
${f}
        /// <summary>Copies every value into another state, without allocating.</summary>
        public void CopyTo(State b)
        {
${Object.keys(s).map(k=>Array.isArray(s[k])?`            Array.Copy(${nm(k)}, b.${nm(k)}, ${s[k].length});`:`            b.${nm(k)} = ${nm(k)};`).join('\n')}
        }
    }
}
`);
console.log(Object.keys(s).length,'fields');
