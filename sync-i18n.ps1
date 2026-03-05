$pairs = @(
  @{ page = "cv_it"; lang = "cast" },
  @{ page = "cv_it"; lang = "eng" },
  @{ page = "cv_it"; lang = "mall" },
  @{ page = "cv_sax"; lang = "cast" },
  @{ page = "cv_sax"; lang = "eng" },
  @{ page = "cv_sax"; lang = "mall" }
)

foreach ($pair in $pairs) {
  $jsonPath = "intern/$($pair.page)/$($pair.lang).json"
  $jsPath = "intern/$($pair.page)/$($pair.lang).js"
  $raw = Get-Content $jsonPath -Raw
  $line = "window.__CV_I18N = window.__CV_I18N || {}; window.__CV_I18N['$($pair.page)'] = window.__CV_I18N['$($pair.page)'] || {}; window.__CV_I18N['$($pair.page)']['$($pair.lang)'] = $raw;"
  Set-Content $jsPath $line
}

Write-Output "i18n JS fallback files synchronized."
