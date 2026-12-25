Feature: Only our own files

  Scenario: Only this site's own files can run
    Then on every page, everything of ours loads and a stranger's script doesn't
