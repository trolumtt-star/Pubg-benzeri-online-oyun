#!/usr/bin/env python3
"""src/ klasöründeki parçaları birleştirip public/index.html ve public/js/game.js üretir."""
import os, time
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'src'); PUB = os.path.join(ROOT, 'public')
HTML = ['p1_head.html', 'p2_lobby.html', 'p3_hud.html']
JS = ['j1_core.js', 'j2_backend.js', 'j3_world.js', 'j4_models.js', 'j4b_soldier.js', 'j5_match.js', 'j6_bots.js', 'j7_player.js', 'j9_net.js', 'j10_social.js', 'j11_gyro.js', 'j12_layout.js', 'j13_admin.js', 'j14_post.js', 'j15_layedit.js', 'j8_ui.js']
ver = str(int(time.time()))
html = ''.join(open(os.path.join(SRC, f), encoding='utf-8').read() for f in HTML)
html += '''<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js"></script>
<script type="importmap">{"imports":{"three":"./lib/three.module.js"}}</script>
<script type="module">
import * as T from 'three';
import { GLTFLoader } from './lib/loaders/GLTFLoader.js';
import * as SkeletonUtils from './lib/utils/SkeletonUtils.js';
import { mergeVertices } from './lib/utils/BufferGeometryUtils.js';
import { Sky } from './lib/objects/Sky.js';
window.THREE = Object.assign({}, T, { GLTFLoader, SkeletonUtils, Sky, mergeVertices });
import('./js/game.js?v=%s').catch(e => { document.getElementById('bootMsg').textContent = 'Oyun yüklenemedi: ' + e.message; console.error(e); });
</script>
</body>
</html>
''' % ver
code = '\n'.join(open(os.path.join(SRC, f), encoding='utf-8').read() for f in JS if os.path.exists(os.path.join(SRC, f)))
code += '''
if (location.search.indexOf('debug') >= 0) window.__dbg = { GYRO, CHAT, layoutHUD, LAY, poseSoldier, makeGun, WEAPONS, CHEAT, admRefresh, POST, INTRO, LAYED, STYLES, openSheet, VOICE, ICON, ASSETS, get lobbySold() { return lobbySold; }, M, gameTick, API, S, startMatch, leaveMatch, takeItem, newW, IN, BUILD, WALLS, OBST, groundH, floorAt, openSheet, closeSheet, endMatch, HUD, PANELS, playerUpd, segWorld, collide, curWeapon, TOWNS, damage, SOLD, NET: typeof NET !== 'undefined' ? NET : null, get camera() { return camera; }, get renderer() { return renderer; }, get scene() { return scene; } };
'''
os.makedirs(os.path.join(PUB, 'js'), exist_ok=True)
open(os.path.join(PUB, 'index.html'), 'w', encoding='utf-8').write(html)
open(os.path.join(PUB, 'js', 'game.js'), 'w', encoding='utf-8').write(code)
print('index.html', len(html), 'game.js', len(code))
