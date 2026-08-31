/**
 * 字卡组合功能 — 将多个回复字卡随机拼成一条消息
 * 放于 js/features/combo-reply.js
 */
(function () {
    'use strict';

    // 确保设置对象里有组合相关的默认值
    function ensureDefaults() {
        if (typeof settings === 'undefined') return;
        if (settings.comboMode === undefined) settings.comboMode = false;
        if (settings.comboCardCountMin === undefined) settings.comboCardCountMin = 2;
        if (settings.comboCardCountMax === undefined) settings.comboCardCountMax = 3;
        if (settings.comboSeparator === undefined) settings.comboSeparator = '，';
    }

    // 核心：从回复库里随机抽 N 张字卡拼成一句话
    window._comboPickReply = function (replyPool) {
        var minC = Math.max(1, settings.comboCardCountMin || 1);
        var maxC = Math.max(minC, settings.comboCardCountMax || 3);
        var count = minC + Math.floor(Math.random() * (maxC - minC + 1));
        var parts = [];
        for (var c = 0; c < count; c++) {
            var picked = replyPool[Math.floor(Math.random() * replyPool.length)];
            if (picked && String(picked).trim()) {
                parts.push(String(picked).trim());
            }
        }
        return parts.length ? parts.join(settings.comboSeparator || '，') : '';
    };

    window._isComboOn = function () {
        return typeof settings !== 'undefined' && settings.comboMode === true;
    };

    // 把开关面板注入到聊天设置里
    function injectUI() {
        var panel = document.getElementById('cs-panel-chat');
        if (!panel || document.getElementById('combo-mode-section')) return;

        var div = document.createElement('div');
        div.id = 'combo-mode-section';
        div.innerHTML =
            '<p class="cs-group-label" style="margin-top:8px;">🧩 字卡组合</p >' +
            '<div class="cs-card">' +
              '<div class="setting-pill-row" id="combo-mode-toggle">' +
                '<span class="setting-pill-icon"><i class="fas fa-puzzle-piece"></i></span>' +
                '<span class="setting-pill-label">多条字卡拼成一句</span>' +
                '<div class="setting-pill-switch"><div class="setting-pill-knob"></div></div>' +
              '</div>' +
              '<div id="combo-options" style="display:none;">' +
                '<div class="cs-slider-row" style="margin-top:10px;">' +
                  '<span class="cs-slider-label">最少几张</span>' +
                  '<input type="range" min="1" max="8" step="1" value="2" class="font-size-slider" id="combo-min-slider">' +
                  '<span class="cs-slider-val" id="combo-min-value">2</span>' +
                '</div>' +
                '<div class="cs-slider-row">' +
                  '<span class="cs-slider-label">最多几张</span>' +
                  '<input type="range" min="2" max="10" step="1" value="3" class="font-size-slider" id="combo-max-slider">' +
                  '<span class="cs-slider-val" id="combo-max-value">3</span>' +
                '</div>' +
                '<div style="display:flex;align-items:center;gap:8px;margin-top:10px;">' +
                  '<span class="cs-slider-label" style="flex-shrink:0;">分隔方式</span>' +
                  '<select id="combo-sep-select" style="flex:1;padding:6px 8px;border:1.5px solid var(--border-color);border-radius:10px;background:var(--primary-bg);color:var(--text-primary);font-size:13px;outline:none;">' +
                    '<option value="，" selected>逗号（我，你）</option>' +
                    '<option value=" ">空格（我 你）</option>' +
                    '<option value="">无分隔（我你）</option>' +
                    '<option value="；">分号（我；你）</option>' +
                    '<option value="、">顿号（我、你）</option>' +
                    '<option value="～">波浪（我～你）</option>' +
                    '<option value=" | ">竖线（我 | 你）</option>' +
                    '<option value="custom">自定义…</option>' +
                  '</select>' +
                '</div>' +
                '<div id="combo-custom-row" style="display:none;margin-top:8px;">' +
                  '<span class="cs-slider-label" style="flex-shrink:0;">自定义</span>' +
                  '<input id="combo-custom-sep" maxlength="6" placeholder="输入分隔符" style="flex:1;padding:6px 8px;border:1.5px solid var(--border-color);border-radius:10px;background:var(--primary-bg);color:var(--text-primary);font-size:13px;outline:none;">' +
                '</div>' +
                '<div id="combo-preview" style="margin-top:10px;padding:8px;background:var(--primary-bg);border-radius:8px;font-size:12px;color:var(--text-secondary);text-align:center;">预览：字卡A，字卡B</div>' +
              '</div>' +
            '</div>';
        panel.appendChild(div);
        setTimeout(bindEvents, 100);
    }

    function bindEvents() {
        var toggle  = document.getElementById('combo-mode-toggle');
        var opts    = document.getElementById('combo-options');
        var minS    = document.getElementById('combo-min-slider');
        var maxS    = document.getElementById('combo-max-slider');
        var minV    = document.getElementById('combo-min-value');
        var maxV    = document.getElementById('combo-max-value');
        var sepSel  = document.getElementById('combo-sep-select');
        var cusRow  = document.getElementById('combo-custom-row');
        var cusInp  = document.getElementById('combo-custom-sep');
        var preview = document.getElementById('combo-preview');

        function refreshUI() {
            if (toggle) toggle.classList.toggle('active', !!settings.comboMode);
            if (opts)   opts.style.display = settings.comboMode ? 'block' : 'none';
            if (minS)   minS.value = settings.comboCardCountMin || 2;
            if (maxS)   maxS.value = settings.comboCardCountMax || 3;
            if (minV)   minV.textContent = minS ? minS.value : 2;
            if (maxV)   maxV.textContent = maxS ? maxS.value : 3;
            var sep = settings.comboSeparator || '，';
            var preset = [' ', '', '，', '；', '、', '～', ' | '].indexOf(sep) >= 0;
            if (sepSel) sepSel.value = preset ? sep : 'custom';
            if (cusRow) cusRow.style.display = preset ? 'none' : 'flex';
            if (cusInp && !preset) cusInp.value = sep;
            updatePreview();
        }

        function updatePreview() {
            if (!preview) return;
            var n = settings.comboCardCountMin || 2;
            var s = settings.comboSeparator || '';
            var parts = [];
            for (var i = 0; i < n; i++) parts.push('字卡' + 'ABCDEFGH'.charAt(i));
            preview.textContent = '预览：' + parts.join(s);
        }

        function save() { if (typeof throttledSaveData === 'function') throttledSaveData(); }

        toggle && toggle.addEventListener('click', function () {
            settings.comboMode = !settings.comboMode;
            refreshUI(); save();
        });

        minS && minS.addEventListener('input', function () {
            var v = +this.value;
            if (maxS && v > +maxS.value) { maxS.value = v; settings.comboCardCountMax = v; if (maxV) maxV.textContent = v; }
            settings.comboCardCountMin = v;
            if (minV) minV.textContent = v;
            updatePreview();
        });
        minS && minS.addEventListener('change', save);

        maxS && maxS.addEventListener('input', function () {
            var v = +this.value;
            if (minS && v < +minS.value) { minS.value = v; settings.comboCardCountMin = v; if (minV) minV.textContent = v; }
            settings.comboCardCountMax = v;
            if (maxV) maxV.textContent = v;
            updatePreview();
        });
        maxS && maxS.addEventListener('change', save);

        sepSel && sepSel.addEventListener('change', function () {
            if (this.value === 'custom') {
                if (cusRow) cusRow.style.display = 'flex';
                settings.comboSeparator = cusInp ? cusInp.value : '';
            } else {
                if (cusRow) cusRow.style.display = 'none';
                settings.comboSeparator = this.value;
            }
            updatePreview(); save();
        });

        cusInp && cusInp.addEventListener('input', function () {
            settings.comboSeparator = this.value;
            updatePreview();
        });
        cusInp && cusInp.addEventListener('change', save);

        ensureDefaults();
        refreshUI();
    }

    function init() {
        ensureDefaults();
        var tries = 0;
        var timer = setInterval(function () {
            tries++;
            if (document.getElementById('cs-panel-chat')) { injectUI(); clearInterval(timer); }
            else if (tries > 30) clearInterval(timer);
        }, 300);
        document.addEventListener('click', function (e) {
            if (e.target.closest('#chat-settings')) setTimeout(injectUI, 400);
        });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();
