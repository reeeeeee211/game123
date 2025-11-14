
const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: 350 },
            debug: false
        }
    },
    scene: {
        preload: preload,
        create: create,
        update: update
    }
};

// --- Global Variables ---
let player, cursors, attack, enemies, platforms, roomLocks, enemiesToDisable;
let attackKey, dashKey;
let healthText, dashText, currencyText;
let boss, bossHealthBar, bossHealthBarBg;
let audioCtx; // Audio Context for sound effects

let bossTriggered = false;
let bossDefeated = false;

const ROOM_WIDTH = 800;
const WORLD_WIDTH = ROOM_WIDTH * 3;

const game = new Phaser.Game(config);

function preload() { }

function create() {
    enemiesToDisable = [];
    this.physics.world.setBounds(0, 0, WORLD_WIDTH, 600);
    this.cameras.main.setBounds(0, 0, WORLD_WIDTH, 600);

    // --- Texture Creation ---
    if (!this.textures.exists('ground_texture')) { let t = this.textures.createCanvas('ground_texture', 400, 32); let c = t.getContext(); c.fillStyle = '#4a2d0a'; c.fillRect(0, 0, 400, 32); t.refresh(); }
    if (!this.textures.exists('player_texture')) { let t = this.textures.createCanvas('player_texture', 32, 48); let c = t.getContext(); c.fillStyle = '#00aaff'; c.fillRect(0, 0, 32, 48); t.refresh(); }
    if (!this.textures.exists('enemy_texture')) { let t = this.textures.createCanvas('enemy_texture', 32, 48); let c = t.getContext(); c.fillStyle = '#ff0000'; c.fillRect(0, 0, 32, 48); t.refresh(); }
    if (!this.textures.exists('boss_texture')) { let t = this.textures.createCanvas('boss_texture', 64, 64); let c = t.getContext(); c.fillStyle = '#b30000'; c.fillRect(0, 0, 64, 64); t.refresh(); }
    if (!this.textures.exists('attack_texture')) { let t = this.textures.createCanvas('attack_texture', 50, 20); let c = t.getContext(); c.fillStyle = '#add8e6'; c.fillRect(0, 0, 50, 20); t.refresh(); }
    if (!this.textures.exists('coin_texture')) { let t = this.textures.createCanvas('coin_texture', 10, 10); let c = t.getContext(); c.fillStyle = '#ffd700'; c.fillRect(0, 0, 10, 10); t.refresh(); }

    // --- Group Setup ---
    platforms = this.physics.add.staticGroup();
    enemies = this.physics.add.group();
    roomLocks = this.physics.add.staticGroup();

    // --- Level Creation ---
    const roomLayouts = {
        0: { platforms: [{ x: 400, y: 584, scale: 2 }, { x: 600, y: 450, scale: 1 }, { x: 200, y: 350, scale: 1 }], enemies: [] },
        1: { platforms: [{ x: 400, y: 584, scale: 2 }, { x: 200, y: 450, scale: 1 }, { x: 700, y: 450, scale: 1 }, { x: 750, y: 220, scale: 1 }], enemies: [{ x: 750, y: 180 }, { x: 700, y: 410 }] },
        2: { platforms: [{ x: 400, y: 584, scale: 2 }], enemies: [] }
    };
    for (const roomIndex in roomLayouts) {
        const layout = roomLayouts[roomIndex];
        const offsetX = parseInt(roomIndex) * ROOM_WIDTH;
        layout.platforms.forEach(p => platforms.create(p.x + offsetX, p.y, 'ground_texture').setScale(p.scale).refreshBody());
        layout.enemies.forEach(e => {
            let enemy = enemies.create(e.x + offsetX, e.y, 'enemy_texture');
            enemy.setCollideWorldBounds(true).direction = -1;
        });
    }

    // --- Player Setup ---
    player = this.physics.add.sprite(100, 300, 'player_texture');
    player.setBounce(0.2).setCollideWorldBounds(true);
    player.facing = 'right'; player.health = 3; player.maxHealth = 3; player.isInvincible = false; player.canDash = true; player.isDashing = false; player.currency = 0;
    this.cameras.main.startFollow(player, true, 0.08, 0.08);

    // --- Attack Object Pool Setup ---
    attack = this.physics.add.sprite(-200, -200, 'attack_texture').setOrigin(0.5, 0.5);
    attack.body.setAllowGravity(false);
    attack.setVisible(false);
    attack.body.enable = false;

    // --- Physics and Collisions ---
    this.physics.add.collider(player, platforms);
    this.physics.add.collider(enemies, platforms);
    this.physics.add.collider(player, roomLocks);
    this.physics.add.overlap(attack, enemies, hitEnemy, null, this);
    this.physics.add.collider(player, enemies, playerHit, null, this);

    // --- Input & UI ---
    cursors = this.input.keyboard.createCursorKeys();
    attackKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.Q);
    dashKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT);
    this.add.text(16, 16, 'Arrows: Move & Jump | Q: Attack | Shift: Dash', { fontSize: '16px', fill: '#ffffff' }).setScrollFactor(0);
    healthText = this.add.text(16, 40, 'Health: 3', { fontSize: '18px', fill: '#ffffff' }).setScrollFactor(0);
    dashText = this.add.text(16, 64, 'Dash: Ready', { fontSize: '18px', fill: '#00ff00' }).setScrollFactor(0);
    currencyText = this.add.text(16, 88, 'Coins: 0', { fontSize: '18px', fill: '#ffd700' }).setScrollFactor(0);
}

function update() {
    if (!player || !player.body) {
        return;
    }

    if (player.health <= 0) {
        return;
    }

    if (player.x > 1600 && !bossTriggered && !bossDefeated) {
        bossTriggered = true;
        boss = this.physics.add.sprite(1600 + 600, 450, 'boss_texture');
        boss.setCollideWorldBounds(true).setImmovable(true).setBounce(0.2).setSize(64, 54).setOffset(0, 10);
        boss.health = 20; boss.maxHealth = 20; boss.state = 'idling';
        this.physics.add.collider(boss, platforms);
        this.physics.add.collider(player, boss, playerHit, null, this);
        this.physics.add.overlap(attack, boss, hitBoss, null, this);
        bossHealthBarBg = this.add.rectangle(400, 50, 400, 20, 0x000000).setScrollFactor(0);
        bossHealthBar = this.add.rectangle(400, 50, 400, 20, 0xff0000).setScrollFactor(0);
        roomLocks.create(1600, 300, 'ground_texture').setAlpha(0).refreshBody();
        roomLocks.create(2400, 300, 'ground_texture').setAlpha(0).refreshBody();
        boss.aiTimer = this.time.addEvent({ delay: 2500, callback: () => { if (boss && boss.active && boss.state === 'idling') { decideBossAction.call(this, boss); } }, loop: true });
    }

    if (!player.isDashing) {
        if (cursors.left.isDown) { player.setVelocityX(-160); player.facing = 'left'; } else if (cursors.right.isDown) { player.setVelocityX(160); player.facing = 'right'; } else { player.setVelocityX(0); }
        if (cursors.up.isDown && player.body.touching.down) { playSound('jump'); player.setVelocityY(-330); }
    }

    if (Phaser.Input.Keyboard.JustDown(attackKey)) {
        if (!attack.body.enable) {
            playSound('slash');
            attack.setPosition(player.x + (player.facing === 'left' ? -30 : 30), player.y);
            attack.setVisible(true);
            attack.body.enable = true;
            attack.setVelocityX(player.facing === 'left' ? -400 : 400);
            this.time.delayedCall(500, () => { if (attack) { attack.setVisible(false); attack.body.enable = false; attack.setVelocityX(0); } });
        }
    }

    if (Phaser.Input.Keyboard.JustDown(dashKey) && player.canDash) { player.isDashing = true; player.canDash = false; player.body.setAllowGravity(false); player.setVelocityY(0).setVelocityX(350 * (player.facing === 'left' ? -1 : 1)); dashText.setText('Dash: Cooling Down...').setFill('#ff0000'); this.time.delayedCall(250, () => { player.isDashing = false; player.body.setAllowGravity(true); }); this.time.delayedCall(1000, () => { player.canDash = true; dashText.setText('Dash: Ready').setFill('#00ff00'); }); }

    if (enemies) { enemies.children.iterate(e => { if (e && e.body) { if (e.body.blocked.right) e.direction = -1; else if (e.body.blocked.left) e.direction = 1; e.setVelocityX(50 * e.direction); } }); }
    
    if (boss && boss.active) { if (boss.state === 'idling') { boss.setVelocityX(0); } else if (boss.state === 'jump' && boss.body.touching.down) { boss.state = 'idling'; } }

    // Safely disable enemies that were hit in this frame
    if (enemiesToDisable.length > 0) {
        enemiesToDisable.forEach(e => e.disableBody(true, true));
        enemiesToDisable = [];
    }
}

function decideBossAction(boss) { const nextAttack = Phaser.Math.RND.pick(['charge', 'jump']); boss.setTint(0xffff00); this.time.delayedCall(500, () => { if (!boss.active) return; boss.clearTint(); if (nextAttack === 'charge') { boss.state = 'charge'; const chargeSpeed = 300; const direction = (player.x < boss.x) ? -1 : 1; boss.setVelocityX(chargeSpeed * direction); this.time.delayedCall(1500, () => { if (boss.active) boss.state = 'idling'; }); } else if (nextAttack === 'jump') { boss.state = 'jump'; const jumpPower = -450; const horizontalSpeed = player.x - boss.x; boss.setVelocity(horizontalSpeed, jumpPower); } }); }

function hitEnemy(attack, enemy) {
    if (!attack.body.enable) return;
    playSound('hit');
    attack.setVisible(false);
    attack.body.enable = false;
    enemiesToDisable.push(enemy);
    player.currency += 1;
    currencyText.setText('Coins: ' + player.currency);
    const knockbackDirection = Math.sign(enemy.x - player.x);
    enemy.setVelocityX(knockbackDirection * 200);
    this.time.delayedCall(100, () => {
        if (enemy && enemy.body) {
            enemy.setVelocityX(0);
        }
    });
}

function hitBoss(attack, boss) {
    if (!attack.body.enable) return;
    playSound('hit');
    attack.setVisible(false);
    attack.body.enable = false;
    boss.health--;
    bossHealthBar.width = (boss.health / boss.maxHealth) * 400;
    boss.setTint(0xffffff); this.time.delayedCall(100, () => { if(boss.active) boss.clearTint(); });
    const knockbackDirection = Math.sign(boss.x - player.x);
    boss.setVelocityX(knockbackDirection * 150);
    this.time.delayedCall(100, () => {
        if (boss && boss.body) {
            boss.setVelocityX(0);
        }
    });
    if (boss.health <= 0) { bossDefeated = true; if (boss.aiTimer) boss.aiTimer.destroy(); boss.destroy(); roomLocks.clear(true, true); if(bossHealthBar) bossHealthBar.destroy(); if(bossHealthBarBg) bossHealthBarBg.destroy(); player.currency += 100; currencyText.setText('Coins: ' + player.currency); }
}

function playerHit(player, hit_object) {
    if (player.isInvincible) return;
    playSound('hit');
    player.health -= 1; healthText.setText('Health: ' + player.health);
    const knockbackDirection = Math.sign(player.x - hit_object.x);
    player.setVelocityX(knockbackDirection * 200);
    hit_object.setVelocityX(-knockbackDirection * 100);
    this.time.delayedCall(100, () => {
        if (player && player.body) {
            player.setVelocityX(0);
        }
        if (hit_object && hit_object.body) {
            hit_object.setVelocityX(0);
        }
    });
    if (player.health <= 0) { playSound('death'); this.physics.pause(); player.setTint(0xff0000); this.add.text(player.x, player.y - 50, 'GAME OVER', { fontSize: '48px', fill: '#ff0000' }); return; }
    player.isInvincible = true;
    this.tweens.add({ targets: player, alpha: 0.5, duration: 150, ease: 'Power1', yoyo: true, repeat: 4, onComplete: () => { player.alpha = 1; player.isInvincible = false; } });
}

function playSound(type) {
    if (!audioCtx) { try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { console.error("Web Audio API is not supported"); return; } }
    const now = audioCtx.currentTime;
    const gainNode = audioCtx.createGain();
    gainNode.connect(audioCtx.destination);
    let oscillator = audioCtx.createOscillator();
    oscillator.connect(gainNode);
    switch (type) {
        case 'jump': gainNode.gain.setValueAtTime(0.1, now); gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.2); oscillator.type = 'sine'; oscillator.frequency.setValueAtTime(300, now); oscillator.frequency.exponentialRampToValueAtTime(500, now + 0.1); break;
        case 'slash': gainNode.gain.setValueAtTime(0.05, now); gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.1); oscillator.type = 'square'; oscillator.frequency.setValueAtTime(1200, now); oscillator.frequency.exponentialRampToValueAtTime(800, now + 0.1); break;
        case 'hit': gainNode.gain.setValueAtTime(0.2, now); gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.15); oscillator.type = 'sawtooth'; oscillator.frequency.setValueAtTime(200, now); oscillator.frequency.exponentialRampToValueAtTime(100, now + 0.15); break;
        case 'coin': gainNode.gain.setValueAtTime(0.1, now); gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.1); oscillator.type = 'sine'; oscillator.frequency.setValueAtTime(880, now); break;
        case 'death': gainNode.gain.setValueAtTime(0.2, now); gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.5); oscillator.type = 'square'; oscillator.frequency.setValueAtTime(400, now); oscillator.frequency.exponentialRampToValueAtTime(50, now + 0.5); break;
    }
    oscillator.start(now);
    oscillator.stop(now + 0.5);
}
