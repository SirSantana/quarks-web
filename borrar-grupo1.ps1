# Borra los 49 archivos que ningún archivo del proyecto usa (grupo 1).
# Uso: abre PowerShell en la carpeta quarks-web y ejecuta:  .\borrar-grupo1.ps1
# Si sale un error de permisos, ejecuta antes:  Set-ExecutionPolicy -Scope Process Bypass

$ErrorActionPreference = 'Stop'
if (-not (Test-Path -LiteralPath '.\package.json') -or -not (Test-Path -LiteralPath '.\src\Components')) {
  Write-Host 'Ejecuta este script dentro de la carpeta quarks-web.' -ForegroundColor Red
  exit 1
}

$archivos = @(
  'hooks\useAuth.js',
  'src\Components\Articles\Layout.js',
  'src\Components\Articles\MdxComponents.js',
  'src\Components\Articulos\AnimationCalculator.js',
  'src\Components\Articulos\ArticulosRecomendados.js',
  'src\Components\AsistantMechanic\DiagnosticosRecientes.js',
  'src\Components\AsistantMechanic\PreciosSection.js',
  'src\Components\Box\Box.js',
  'src\Components\Buscador\Buscador.js',
  'src\Components\Buscador\Buscador.module.css',
  'src\Components\Calculator\CompressionCalculator.js',
  'src\Components\Calculator\EngineComparator.js',
  'src\Components\Calculator\Sidebar.js',
  'src\Components\Footer\Footer.module.css',
  'src\Components\Gasolineras\DrawerGasolineras.js',
  'src\Components\Gasolineras\HeaderNavTags.js',
  'src\Components\Gasolineras\SelectOrderBy.js',
  'src\Components\Icon\WidgetComplete.js',
  'src\Components\Icon\WidgetIcon.js',
  'src\Components\Index\CardNegocioPrev.js',
  'src\Components\Index\OpinionesPrev.js',
  'src\Components\LandingPage\CardTallerV2.js',
  'src\Components\LandingPage\FixedHeaderExplore.js',
  'src\Components\LandingPage\HeaderDiagnostico.js',
  'src\Components\LandingPage\HomeSep.js',
  'src\Components\LandingPage\LayoutExplore.js',
  'src\Components\LandingPage\Placecard.js',
  'src\Components\LandingPage\PlacecardAnuncio.js',
  'src\Components\LandingPage\PlacecardAnuncioPastillas.js',
  'src\Components\LandingPage\Section5.js',
  'src\Components\LandingPage\coordenadas.json',
  'src\Components\LayoutOBD.js',
  'src\Components\Obd\prueba.js',
  'src\Components\Register\AddCountryCity.js',
  'src\Components\Repuestos\RepuestoComponent.js',
  'src\Components\Sidebar\Sidebar.js',
  'src\Components\Sidebar\Sidebar.module.css',
  'src\Components\Talleres\Reseña.js',
  'src\Components\Talleres\Revision.js',
  'src\Components\Talleres\SectionAcercaDe.js',
  'src\Components\Talleres\V3\AiAssitantBubble.js',
  'src\Components\Talleres\V3\ModalAsistente.js',
  'src\Components\Talleres\V3\ModalSolicitarServicio.js',
  'src\Components\Talleres\V3\ServiciosTab.js',
  'styles\Map.module.css',
  'styles\Product.module.css',
  'utils\articulosrepuestos.json',
  'utils\generarVariantesSeo.js',
  'utils\marcas.js'
)

$existentes = $archivos | Where-Object { Test-Path -LiteralPath $_ }
Write-Host "Se van a borrar $($existentes.Count) de $($archivos.Count) archivos:" -ForegroundColor Yellow
$existentes | ForEach-Object { Write-Host "  $_" }
$r = Read-Host '¿Continuar? (s/n)'
if ($r -ne 's') { Write-Host 'No se borró nada.'; exit 0 }

foreach ($f in $existentes) { Remove-Item -LiteralPath $f }

# Quita las carpetas que quedaron vacías
foreach ($d in @('hooks','src\Components\Articles','src\Components\Buscador','src\Components\Index','src\Components\Sidebar')) {
  if ((Test-Path -LiteralPath $d) -and -not (Get-ChildItem -LiteralPath $d -Force)) { Remove-Item -LiteralPath $d }
}

Write-Host "Listo: se borraron $($existentes.Count) archivos." -ForegroundColor Green
Write-Host 'Si algo falla, recupéralos con:  git checkout -- .' 
