use std::path::Path;
use std::process::Command;
use std::sync::Mutex;

use tauri::{AppHandle, Emitter, Manager, State};

pub const NEW_WINDOW: &str = "--new-window";

#[derive(Default)]
pub struct StartupFiles(pub Mutex<Option<Vec<String>>>);

pub fn files_in(args: &[String], cwd: &Path) -> Vec<String> {
    args.iter()
        .filter(|a| !a.starts_with('-'))
        .map(|a| cwd.join(a))
        .filter(|p| p.is_file())
        .map(|p| p.to_string_lossy().into_owned())
        .collect()
}// files_in

pub fn second_start(app: &AppHandle, argv: Vec<String>, cwd: String) {
    let files = files_in(argv.get(1..).unwrap_or(&[]), Path::new(&cwd));
    if files.is_empty() {
        let _ = new_window(&[]); // started without a file: a window of its own, as before
        return;
    }
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.unminimize();
        let _ = window.set_focus();
    }
    let _ = app.emit_to("main", "open-from-explorer", files);
}// second_start

fn new_window(files: &[String]) -> std::io::Result<()> {
    Command::new(std::env::current_exe()?).arg(NEW_WINDOW).args(files).spawn().map(|_| ())
}// new_window

#[tauri::command]
pub fn startup_files(state: State<'_, StartupFiles>) -> Vec<String> {
    state.0.lock().unwrap().take().unwrap_or_default()
}// startup_files

#[tauri::command]
pub fn open_in_new_window(paths: Vec<String>) -> Result<(), String> {
    let files: Vec<String> = paths
        .into_iter()
        .filter(|p| !p.starts_with('-') && Path::new(p).is_absolute() && Path::new(p).is_file())
        .collect();
    new_window(&files).map_err(|e| e.to_string())
}// open_in_new_window

#[cfg(test)]
mod tests {
    use super::*;
    use crate::private_file::testing::TempDir;

    #[test]
    fn only_existing_files_count_and_relative_ones_are_made_absolute() {
        let temp = TempDir::new();
        std::fs::write(temp.path().join("a.nessus"), "x").unwrap();
        let b = temp.path().join("b.nessus");
        std::fs::write(&b, "x").unwrap();
        let args: Vec<String> = [NEW_WINDOW, "a.nessus", "missing.nessus", b.to_str().unwrap(), "-flag"].map(String::from).to_vec();

        let files = files_in(&args, temp.path());

        assert_eq!(files, [temp.path().join("a.nessus").to_string_lossy().into_owned(), b.to_string_lossy().into_owned()]);
    }
}
