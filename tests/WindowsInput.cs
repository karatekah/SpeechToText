using System;
using System.Diagnostics;
using System.Threading.Tasks;
using System.Windows.Forms;

// Run explicitly on an interactive desktop. Never send test text to another window.
class WindowsInputTests
{
    static void Check(bool condition, string description)
    {
        if (!condition) throw new Exception(description);
        Console.WriteLine("PASS " + description);
    }

    [STAThread]
    static void Main()
    {
        using (var form = new Form { Text = "SpeechToText input test" })
        {
            var field = new TextBox { Dock = DockStyle.Top, Text = "antes [selección] después" };
            form.Controls.Add(field);
            form.Shown += async delegate {
                try
                {
                    form.Activate();
                    field.Focus();
                    var window = form.Handle;
                    var pid = Process.GetCurrentProcess().Id;
                    var target = await Task.Run(() => Target.Capture(0));
                    Check(target != null && target.Window == window && target.ProcessId == pid,
                          "captures the active application and window");
                    Check(await Task.Run(() => Target.Capture(pid)) == null,
                          "ignores the dictation window");
                    field.Select(6, 11);
                    Check(await Task.Run(() => target.Insert("¡Buenos días!")),
                          "delivers a Spanish dictation");
                    Check(field.Text == "antes ¡Buenos días! después",
                          "only the selection is replaced");
                    field.Select(field.TextLength, 0);
                    var next = await Task.Run(() => Target.Capture(0));
                    Check(next != null && next.Window == window &&
                          await Task.Run(() => next.Insert(" ¿Qué tal?")) &&
                          field.Text == "antes ¡Buenos días! después ¿Qué tal?",
                          "a second dictation inserts only the latest phrase");
                }
                catch (Exception error)
                {
                    Console.Error.WriteLine(error);
                    Environment.ExitCode = 1;
                }
                finally { form.Close(); }
            };
            Application.Run(form);
        }
    }
}
