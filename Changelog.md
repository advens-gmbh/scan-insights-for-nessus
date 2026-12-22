# Changelog

- Version 1.1.0 (2026-12-xx)
  - New:
    - Added optional update check to get notified about new releases
    - Plugin output can be added to the export
    - The installers register the app with the `.nessus` file extension
    - New Settings page

  - BugFix:
    - Export only writes files with the extension of the chosen format
    - CSV export also neutralizes formulas after leading spaces or line breaks

  - Modified:
    - Settings and recents are saved to a tmp file first, to avoid configuration loss

- Version 1.0.0 (2026-11-17)
  - Initial release
