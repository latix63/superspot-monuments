// Écran d'attente du duel. Ces deux vues Google restent indépendantes du jeu.
// Seule la dernière vue reçue est conservée, le temps de la manche.
const spectator = (() => {
  let mode = null, frame = null, trail = [], receivedAt = 0, overview = false;
  let map, line, arrow, startMarker, pano, panoId, failedPano;
  const modes = ['map', 'pano', 'photo'];

  function start() {
    $('#scr-wait').classList.add('watching');
    $('#watch-controls').hidden = false;
    for (const key of modes) $('#watch-'+key+'-btn').onclick = () => select(key);
    $('#watch-fit').onclick = () => {
      overview = !overview;
      if (!overview) map.setZoom(16);
      drawMap(true);
    };
    select('map');
  }

  function stop() {
    if (!mode) return;
    mode = frame = panoId = failedPano = null;
    receivedAt = 0;
    trail = [];
    overview = false;
    pano?.setVisible(false);
    line?.setPath([]);
    $('#scr-wait').classList.remove('watching');
    $('#watch-controls').hidden = $('#watch-stage').hidden = true;
    $('#wait-photo').hidden = false;
  }

  function select(key) {
    if (mode === key) return;
    mode = key;
    for (const k of modes) $('#watch-'+k+'-btn').setAttribute('aria-pressed',String(k === mode));
    $('#wait-photo').hidden = mode !== 'photo';
    $('#watch-stage').hidden = mode === 'photo';
    $('#watch-map').hidden = mode !== 'map';
    $('#watch-pano').hidden = mode !== 'pano';
    $('#watch-fit').hidden = true;
    if (mode !== 'pano') pano?.setVisible(false);
    draw(true);
  }

  function signal(away) {
    const stale = away || (frame && Date.now() - receivedAt > 8000);
    const el = $('#watch-signal');
    const text = stale ? tr('Signal interrompu') : frame ? tr('En direct') : tr('Connexion…');
    if (el.textContent !== text) el.textContent = text;
    el.classList.toggle('live', !!frame && !stale);
  }

  function update(next, path) {
    if (!mode) return;
    const first = !frame;
    const moved = first || frame.pos.lat !== next.pos.lat || frame.pos.lng !== next.pos.lng;
    if (first && map) map.setZoom(16);
    frame = next;
    receivedAt = Date.now();
    if (path) trail = path.map(([lat,lng]) => ({lat,lng}));
    signal(false);
    draw(first, moved || !!path);
  }

  function message(text) {
    const el = $('#watch-message');
    el.hidden = !text;
    if (el.textContent !== text) el.textContent = text;
  }

  function draw(switched, moved = true) {
    if (mode === 'photo') return;
    if (!frame) { message(tr('En attente de la position…')); return; }
    try {
      if (mode === 'map') {
        drawMap(switched, moved);
        message('');
      } else {
        drawStreet(switched);
      }
    } catch (e) {
      // Un service cartographique indisponible ne doit jamais bloquer les résultats.
      message(mode === 'map' ? tr('Carte indisponible.') : tr('Street View indisponible. Essaie la carte.'));
    }
  }

  function drawMap(switched, moved) {
    const maps = google.maps;
    if (!map) {
      map = new maps.Map($('#watch-map'), {
        center: frame.pos, zoom: 16, maxZoom: 19, styles: MAP_STYLES,
        disableDefaultUI: true, zoomControl: true, clickableIcons: false,
        keyboardShortcuts: false, gestureHandling: 'greedy',
      });
      line = new maps.Polyline({ map, clickable: false, strokeColor: '#2367da', strokeWeight: 5, strokeOpacity: .88 });
      startMarker = new maps.Marker({ map, clickable: false, title: tr('Départ'),
        icon: { path: maps.SymbolPath.CIRCLE, scale: 7, fillColor: '#148450', fillOpacity: 1, strokeColor: '#fff', strokeWeight: 2 } });
      arrow = new maps.Marker({ map, clickable: false, zIndex: 2 });
    }
    if (switched) maps.event.trigger(map, 'resize');
    arrow.setIcon({ path: maps.SymbolPath.FORWARD_CLOSED_ARROW, rotation: frame.heading,
      scale: 6, fillColor: '#e10600', fillOpacity: 1, strokeColor: '#fff', strokeWeight: 2 });
    if (!switched && !moved) return;
    const start = { lat:S.spawn.lat, lng:S.spawn.lng };
    const points = [start, ...trail, frame.pos];
    startMarker.setPosition(start);
    line.setPath(points);
    arrow.setPosition(frame.pos);
    if (overview) {
      const bounds = new maps.LatLngBounds();
      points.forEach(p => bounds.extend(p));
      map.fitBounds(bounds, 50);
    } else if (switched) map.setCenter(frame.pos);
    else map.panTo(frame.pos);
    $('#watch-fit').hidden = false;
    $('#watch-fit').textContent = overview ? tr('Suivre le joueur') : tr('Tout le trajet');
  }

  function syncCamera() {
    pano.setPov({ heading: frame.heading, pitch: frame.pitch });
    pano.setZoom(frame.zoom);
  }

  function drawStreet(switched) {
    const maps = google.maps;
    if (!pano) {
      // Création à la première demande seulement. Aucun partage d'écran ou de clé.
      pano = new maps.StreetViewPanorama($('#watch-pano'), {
        visible: false, disableDefaultUI: true, addressControl: false, showRoadLabels: false,
        clickToGo: false, linksControl: false, scrollwheel: false, disableDoubleClickZoom: true,
        motionTracking: false, motionTrackingControl: false, enableCloseButton: false,
      });
      pano.addListener('status_changed', () => {
        if (mode !== 'pano' || !frame || panoId !== frame.pano) return;
        if (pano.getStatus() === maps.StreetViewStatus.OK) {
          failedPano = null;
          syncCamera();
          message('');
        } else {
          failedPano = panoId;
          message(tr('Street View indisponible. Essaie la carte.'));
        }
      });
    }
    // Ne recharger le panorama qu'au changement de rue ou après une erreur.
    if (frame.pano !== panoId || (switched && failedPano)) {
      failedPano = null;
      panoId = frame.pano;
      pano.setPano(panoId);
    }
    if (switched) {
      pano.setVisible(true);
      maps.event.trigger(pano, 'resize');
    }
    if (failedPano) return;
    syncCamera();
    message('');
  }
  return {start, stop, update, signal};
})();
