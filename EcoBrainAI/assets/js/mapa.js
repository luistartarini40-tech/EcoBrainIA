/* ============================================================
   MAPA.JS — Mapa da página de Contato (biblioteca Leaflet)
   ------------------------------------------------------------
   Usa OpenStreetMap (gratuito, sem chave de API) via Leaflet.
   Só funciona com internet ativa (carrega os "tiles" do mapa
   de um servidor externo) — isso é uma dependência de rede que
   já existia no projeto original, mantida aqui.

   ATENÇÃO — CORRIGIR ANTES DE ENTREGAR:
   O arquivo original tinha o texto "Fatec Arthur de Azevedo de
   Mogi Mirim" no popup do mapa, mas o README do projeto diz que
   a escola é a "Etec Pedro Ferreira Alves". Corrigi o texto do
   popup abaixo, mas as COORDENADAS continuam as mesmas do
   arquivo original — eu não tenho como confirmar se elas
   realmente apontam para o endereço da Etec Pedro Ferreira
   Alves. Confira no Google Maps e ajuste `enderecoEscola` se
   necessário.
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {
  const mapaEl = document.getElementById('map');
  if (!mapaEl || typeof L === 'undefined') return; // Leaflet não carregou (ex.: sem internet)

  // [latitude, longitude] — confirme se está correto para a sua escola
  const enderecoEscola = [-22.4223031891046, -46.949371420697496];
  const nomeEscola = 'Etec Pedro Ferreira Alves';

  const map = L.map('map', { scrollWheelZoom: false }).setView(enderecoEscola, 17);

  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap',
  }).addTo(map);

  L.marker(enderecoEscola)
    .addTo(map)
    .bindPopup(`<b>${nomeEscola}</b>`)
    .openPopup();
});
