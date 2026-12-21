using System;
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Threading.Tasks;
using System.Windows.Forms;

// Run explicitly on an interactive desktop. Never send test text to another window.
class WindowsInputTests
{
    [DllImport("user32.dll")]
    static extern uint GetClipboardSequenceNumber();

    static void Check(bool condition, string description)
    {
        if (!condition) throw new Exception(description);
        Console.WriteLine("PASS " + description);
    }

    [STAThread]
    static void Main()
    {
        using (var form = new Form { Text = "SpeechToText input test · Keep this window focused" })
        {
            form.Width = 480;
            var field = new TextBox { Dock = DockStyle.Top, Text = "antes [selección] después" };
            var editor = new System.Windows.Controls.TextBox();
            form.Controls.Add(new System.Windows.Forms.Integration.ElementHost {
                Dock = DockStyle.Bottom, Child = editor
            });
            form.Controls.Add(field);
            form.Shown += async delegate {
                try
                {
                    await Task.Delay(150);
                    form.Activate();
                    for (int i = 0; Form.ActiveForm != form && i < 50; i++) await Task.Delay(100);
                    Check(Form.ActiveForm == form && field.Focus(), "test window owns the keyboard");
                    var window = form.Handle;
                    uint clipboard = GetClipboardSequenceNumber();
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
                    Check(clipboard == GetClipboardSequenceNumber(), "native insertion preserves the clipboard");
                    field.ReadOnly = true;
                    Check(!await Task.Run(() => next.Insert("blocked")), "rejects a read-only destination");
                    field.ReadOnly = false;

                    editor.Focus();
                    await Task.Delay(100);
                    var managed = await Task.Run(() => Target.Capture(0));
                    Check(managed != null && managed.Window == window, "captures a windowless text field");
                    Check(!await Task.Run(() => next.Insert("blocked")), "rejects a different field in the same window");
                    clipboard = GetClipboardSequenceNumber();
                    Check(await Task.Run(() => managed.Insert("¡Año 2026!")), "sends Unicode text");
                    await Task.Delay(250);
                    Check(editor.Text == "¡Año 2026!", "the field receives the full phrase");
                    Check(clipboard == GetClipboardSequenceNumber(), "Unicode input preserves the clipboard");
                    field.UseSystemPasswordChar = true;
                    field.Focus();
                    Check(await Task.Run(() => Target.Capture(0)) == null, "rejects password fields");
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
