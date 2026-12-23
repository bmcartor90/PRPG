using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Reflection;
using System.Text.Json;

namespace Lamplight
{
    /// <summary>
    /// The checker. Replays the recorded buttons in C# and compares every number of the state with the JavaScript run, every step.
    /// Not part of the game: it uses reflection and files. dotnet run -c Release --project csharp
    /// </summary>
    static class Program
    {
        const double Tolerance = 1e-6;
        static readonly BindingFlags Pub = BindingFlags.Public | BindingFlags.Instance;
        static int failed;
        static void Say(bool ok, string text) { if (!ok) failed++; Console.WriteLine((ok ? "PASS  " : "FAIL  ") + text); }

        static double Num(object v, int i) => v switch { double d => d, int n => n, bool b => b ? 1 : 0, double[] a => a[i], int[] a => a[i], _ => throw new Exception("odd field") };
        static Input Keys(int c) => new Input { x = (c & 3) - 1, y = ((c >> 2) & 3) - 1, jump = (c & 16) != 0, sword = (c & 32) != 0, shield = (c & 64) != 0, swap = (c & 128) != 0 };
        static void Place(State s, double x, double y) { s.x = x; s.y = y; }

        static int Main()
        {
            string dir = Directory.GetCurrentDirectory(); while (dir != null && !File.Exists(Path.Combine(dir, "trace", "trace.json"))) { string sub = Path.Combine(dir, "csharp"); dir = File.Exists(Path.Combine(sub, "trace", "trace.json")) ? sub : Path.GetDirectoryName(dir); }
            if (dir == null) { Console.WriteLine("No trace. Run: node export_trace.js"); return 1; }
            using var doc = JsonDocument.Parse(File.ReadAllBytes(Path.Combine(dir, "trace", "trace.json"))); var root = doc.RootElement;
            byte[] raw = File.ReadAllBytes(Path.Combine(dir, "trace", "trace.bin")); var want = new double[raw.Length / 8]; Buffer.BlockCopy(raw, 0, want, 0, raw.Length);
            int size = root.GetProperty("size").GetInt32(), steps = root.GetProperty("steps").GetInt32();
#if NO_TOYS
            Console.WriteLine("NOTE  Toys.cs is not here yet: the run will part ways at the first toy.");
#endif
#if NO_FOES
            Console.WriteLine("NOTE  Foes.cs is not here yet: monsters are missing.");
#endif
            // fields, in the order the trace has them
            var fields = new List<(FieldInfo f, int n, string name)>(); var missing = new List<string>();
            foreach (var e in root.GetProperty("fields").EnumerateArray()) { string name = e[0].GetString(); var f = typeof(State).GetField(name, Pub); if (f == null) missing.Add(name); fields.Add((f, e[1].GetInt32(), name)); }
            Say(missing.Count == 0 && fields.Count == typeof(State).GetFields(Pub).Length, $"the state has the same {fields.Count} fields {string.Join(' ', missing)}"); if (missing.Count > 0) return 1;

            var T = new Tuning(); var odd = new List<string>(); int seen = 0;
            foreach (var p in root.GetProperty("tuning").EnumerateObject()) { var f = typeof(Tuning).GetField(p.Name, Pub); seen++; if (f == null) odd.Add(p.Name + " missing"); else if ((double)f.GetValue(T) != p.Value.GetDouble()) odd.Add(p.Name + " " + f.GetValue(T) + " not " + p.Value.GetDouble()); }
            Say(odd.Count == 0, $"all {seen} tuning values are the same{(odd.Count > 0 ? ": " + string.Join(", ", odd.GetRange(0, Math.Min(8, odd.Count))) + (odd.Count > 8 ? $" and {odd.Count - 8} more" : "") : "")}");
            var L = Level.Main; var lv = new List<string>();
            foreach (var p in root.GetProperty("level").EnumerateObject())
            {
                object v = typeof(Level).GetField(p.Name, Pub)?.GetValue(L); if (v == null) { lv.Add(p.Name); continue; } var got = new List<double>(); var js = new List<double>();
                if (v is double[] a) got.AddRange(a); else foreach (var row in (double[][])v) { got.Add(row.Length); got.AddRange(row); }
                foreach (var e in p.Value.EnumerateArray()) if (e.ValueKind == JsonValueKind.Array) { js.Add(e.GetArrayLength()); foreach (var q in e.EnumerateArray()) js.Add(q.GetDouble()); } else js.Add(e.GetDouble());
                if (got.Count != js.Count) lv.Add(p.Name); else for (int i = 0; i < js.Count; i++) if (got[i] != js[i]) { lv.Add(p.Name); break; }
            }
            Say(lv.Count == 0, $"the level is the same {string.Join(' ', lv)}");

            // the recorded run, step by step
            var s = Sim.MakeState(L); var keys = root.GetProperty("keys"); double largest = 0; string largestAt = "nowhere", first = null, firstBit = null; long exact = 0, total = 0; int won = -1, wonJs = -1; bool finite = true;
            int doneAt = 0; { int p = 0; foreach (var (f, n, name) in fields) { if (name == "done") doneAt = p; p += Math.Max(1, n); } }
            for (int k = 0; k <= steps; k++)
            {
                if (k > 0) Sim.Step(s, Keys(keys[k - 1].GetInt32()), T, L);
                int p = k * size; if (wonJs < 0 && want[p + doneAt] != 0) wonJs = k; if (won < 0 && s.done) won = k;
                foreach (var (f, n, name) in fields)
                {
                    object v = f.GetValue(s); int m = Math.Max(1, n);
                    for (int i = 0; i < m; i++, p++)
                    {
                        double g = Num(v, i), d = Math.Abs(g - want[p]); total++; if (g == want[p]) exact++; else if (firstBit == null) firstBit = $"step {k}, {name}{(n > 0 ? "[" + i + "]" : "")}: C# {g:R}, JavaScript {want[p]:R}";
                        if (double.IsNaN(g)) finite = false; if (d > largest) { largest = d; largestAt = $"step {k}, {name}{(n > 0 ? "[" + i + "]" : "")}"; }
                        if (d > Tolerance && first == null) first = $"step {k} ({k / 60.0:F2} s), {name}{(n > 0 ? "[" + i + "]" : "")}: C# {g:R}, JavaScript {want[p]:R}, at x {s.x:F2} in mode {s.st}";
                    }
                }
                if (first != null) break;
            }
            Say(first == null, first == null ? $"every number matches to {Tolerance:0e0} for all {steps} steps" : "first difference: " + first);
            Say(first == null && won == wonJs && won > 0, $"the C# game wins at step {won}, the JavaScript game at step {wonJs}{(won > 0 ? $" ({won / 60.0:F2} s)" : "")}");
            Console.WriteLine($"      {exact} of {total} numbers are identical to the last bit; largest difference {largest:R} at {largestAt}{(firstBit != null ? "; first unequal bit at " + firstBit : "")}");
            Say(finite, "no broken number");

            // random buttons from every checkpoint: only the end state is compared
            var rk = root.GetProperty("randomKeys"); int rs = root.GetProperty("randomSteps").GetInt32(), shift = root.GetProperty("randomShift").GetInt32(), len = rk.GetArrayLength(), q0 = 0, same = 0; double worst = 0; string worstAt = "";
            foreach (var end in root.GetProperty("randomEnd").EnumerateArray())
            {
                var a = Sim.MakeState(L); Place(a, L.checks[q0][0], L.checks[q0][1] - 0.01); for (int k = 0; k < rs; k++) Sim.Step(a, Keys(rk[(k + q0 * shift) % len].GetInt32()), T, L);
                int p = 0; double w = 0; string at = ""; foreach (var (f, n, name) in fields) { object v = f.GetValue(a); for (int i = 0; i < Math.Max(1, n); i++, p++) { double d = Math.Abs(Num(v, i) - end[p].GetDouble()); if (d > w) { w = d; at = name; } } }
                if (w <= Tolerance) same++; if (w > worst) { worst = w; worstAt = $"run {q0}, {at}"; } q0++;
            }
            Say(same == q0, $"random buttons from all {q0} checkpoints, {rs} steps each: {same} end in the same state (largest difference {worst:R}{(worst > 0 ? " in " + worstAt : "")})");

            // cost, and no garbage
            var t1 = Sim.MakeState(L); var kk = new Input[steps]; for (int k = 0; k < steps; k++) kk[k] = Keys(keys[k].GetInt32());
            for (int k = 0; k < steps; k++) Sim.Step(t1, kk[k], T, L);
            t1 = Sim.MakeState(L); long mem = GC.GetAllocatedBytesForCurrentThread(); var sw = Stopwatch.StartNew(); for (int k = 0; k < steps; k++) Sim.Step(t1, kk[k], T, L); sw.Stop(); mem = GC.GetAllocatedBytesForCurrentThread() - mem;
            Say(mem < 200, $"a whole run allocates nothing in Step ({mem} bytes measured) and takes {sw.Elapsed.TotalMilliseconds * 1000 / steps:F1} microseconds a step");
            var c1 = new State(); t1.CopyTo(c1); bool copied = true; foreach (var (f, n, name) in fields) for (int i = 0; i < Math.Max(1, n); i++) if (Num(f.GetValue(t1), i) != Num(f.GetValue(c1), i)) copied = false; Say(copied, "CopyTo copies every field");
            Console.WriteLine(failed == 0 ? "\nALL PASS" : $"\n{failed} FAILED"); return failed == 0 ? 0 : 1;
        }
    }
}
