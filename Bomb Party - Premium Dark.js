// ==UserScript==
// @name         Bomb Party - Premium Dark
// @version      0.4.0
// @description  Black Premium UI.
// @author       RudsonArruda
// @match        *.jklm.fun/games/bombparty*
// @grant        none
// ==/UserScript==

(() => {
    'use strict';
    window.BPS = window.BPS || {
        lastSyl: "",
        delay: 60,
        errorRate: 5,
        sortFreq: 'asc',
        sortLen: null
    };

    const s = {
        panel: "position:fixed;top:10px;right:10px;background:rgba(0,0,0,0.96);border:1px solid #333;border-radius:10px;padding:12px;z-index:9999;width:260px;color:#fff;font-family:'Segoe UI', Roboto, Helvetica, Arial, sans-serif;font-weight:700;box-shadow:0 8px 25px rgba(0,0,0,0.9);user-select:none;",
        header: "display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;gap:6px;cursor:move;",
        btn: "background:#1a1a1a;border:1px solid #333;color:#999;padding:6px 4px;cursor:pointer;border-radius:5px;font-size:9px;transition:0.2s;text-transform:uppercase;font-weight:800;flex:1;letter-spacing:0.5px;",
        active: "background:#333;border-color:#00FF00;color:#00FF00;",
        result: "padding:8px;text-align:center;cursor:pointer;border-bottom:1px solid #111;transition:0.2s;letter-spacing:0.3px;",
        highlight: "color:#00FF00;font-weight:900;",
        label: "font-size:10px;color:#777;display:block;margin-bottom:2px;font-weight:800;",
        val: "color:#00FF00;font-weight:900;float:right;",
        settingsArea: "display:none;margin-top:10px;padding-top:12px;border-top:1px solid #222;",
        noScroll: "max-height:280px;overflow-y:auto;scrollbar-width:none;ms-overflow-style:none;"
    };

    let fullDict = [];

    async function loadDicts() {
        const url = "https://raw.githubusercontent.com/RudsonArruda/Palavras-PT-BR-Frequentes-para-o-BombParty/refs/heads/main/Palavras%20PT-BR%20Frequentes%20para%20o%20BombParty.txt";
        try {
            const resp = await fetch(url);
            const text = await resp.text();
            fullDict = text.split('\n').map(l => l.trim().toLowerCase()).filter(l => l.length > 0);
            updateUI("(Dicionário OK)");
        } catch (e) { updateUI("Erro!"); }
    }

    function makeDraggable(el) {
        let pos1 = 0, pos2 = 0, pos3 = 0, pos4 = 0;
        const header = el.querySelector('#bps-header');
        header.onmousedown = (e) => {
            if (e.target.tagName === 'BUTTON') return;
            e.preventDefault();
            pos3 = e.clientX;
            pos4 = e.clientY;
            document.onmouseup = () => { document.onmouseup = null; document.onmousemove = null; };
            document.onmousemove = (e) => {
                e.preventDefault();
                pos1 = pos3 - e.clientX;
                pos2 = pos4 - e.clientY;
                pos3 = e.clientX;
                pos4 = e.clientY;
                el.style.top = (el.offsetTop - pos2) + "px";
                el.style.left = (el.offsetLeft - pos1) + "px";
                el.style.right = "auto";
            };
        };
    }

    function createUI() {
        const styleSheet = document.createElement("style");
        styleSheet.innerText = `
            #bps-results::-webkit-scrollbar { display: none; }
            input[type=range] { cursor: pointer; }
        `;
        document.head.appendChild(styleSheet);

        const main = document.createElement('div');
        main.id = "bps-main-panel";
        main.style.cssText = s.panel;
        main.innerHTML = `
            <div id="bps-header" style="${s.header}">
                <button id="sort-freq" style="${s.btn}${s.active}">FREQUÊNCIA ↓</button>
                <button id="sort-len" style="${s.btn}">TAMANHO</button>
                <button id="bps-settings-btn" style="${s.btn} flex:0; padding:6px 8px;">⚙️</button>
            </div>

            <div id="bps-settings" style="${s.settingsArea}">
                <div style="margin-bottom:10px">
                    <span style="${s.label}">DELAY DIGITAÇÃO: <span id="v-delay" style="${s.val}">60ms</span></span>
                    <input type="range" id="bps-delay" min="10" max="200" value="60" style="width:100%;accent-color:#00FF00">
                </div>
                <div style="margin-bottom:10px">
                    <span style="${s.label}">CHANCE DE TYPO: <span id="v-error" style="${s.val}">5%</span></span>
                    <input type="range" id="bps-error" min="0" max="15" value="5" style="width:100%;accent-color:#00FF00">
                </div>
            </div>

            <div id="bps-results" style="${s.noScroll} font-size:13px;color:#eee;border-top:1px solid #222">Carregando...</div>
        `;
        document.body.appendChild(main);
        makeDraggable(main);

        const btnFreq = main.querySelector('#sort-freq');
        const btnLen = main.querySelector('#sort-len');
        const setBtn = main.querySelector('#bps-settings-btn');
        const setArea = main.querySelector('#bps-settings');

        btnFreq.onclick = () => {
            window.BPS.sortLen = null;
            window.BPS.sortFreq = window.BPS.sortFreq === 'asc' ? 'desc' : 'asc';
            btnFreq.innerText = `FREQUÊNCIA ${window.BPS.sortFreq === 'asc' ? '↓' : '↑'}`;
            btnFreq.style.cssText = s.btn + s.active;
            btnLen.innerText = "TAMANHO";
            btnLen.style.cssText = s.btn;
            refreshMatches();
        };

        btnLen.onclick = () => {
            window.BPS.sortFreq = null;
            window.BPS.sortLen = window.BPS.sortLen === 'asc' ? 'desc' : 'asc';
            btnLen.innerText = `TAMANHO ${window.BPS.sortLen === 'asc' ? '↓' : '↑'}`;
            btnLen.style.cssText = s.btn + s.active;
            btnFreq.innerText = "FREQUÊNCIA";
            btnFreq.style.cssText = s.btn;
            refreshMatches();
        };

        setBtn.onclick = () => {
            const isVisible = setArea.style.display === 'block';
            setArea.style.display = isVisible ? 'none' : 'block';
            setBtn.style.color = isVisible ? '#999' : '#00FF00';
        };

        main.querySelector('#bps-delay').oninput = (e) => {
            window.BPS.delay = parseInt(e.target.value);
            main.querySelector('#v-delay').innerText = e.target.value + "ms";
        };
        main.querySelector('#bps-error').oninput = (e) => {
            window.BPS.errorRate = parseInt(e.target.value);
            main.querySelector('#v-error').innerText = e.target.value + "%";
        };
    }

    function refreshMatches() {
        if (!window.BPS.lastSyl) return;
        let matches = fullDict.filter(w => w.includes(window.BPS.lastSyl));
        if (window.BPS.sortFreq) {
            if (window.BPS.sortFreq === 'desc') matches.reverse();
        }
        else if (window.BPS.sortLen) {
            matches.sort((a, b) => window.BPS.sortLen === 'asc' ? a.length - b.length : b.length - a.length);
        }
        updateUI("", matches);
    }

    function updateUI(msg, matches = []) {
        const res = document.getElementById('bps-results');
        if (!res) return;
        if (matches.length === 0) { res.innerHTML = `<div style="padding:15px;text-align:center;color:#666">${msg}</div>`; return; }
        res.innerHTML = "";
        matches.slice(0, 15).forEach(word => {
            const div = document.createElement('div');
            div.style.cssText = s.result;
            div.innerHTML = word.replace(window.BPS.lastSyl, `<span style="${s.highlight}">$&</span>`);
            div.onclick = () => simulateTyping(word);
            div.onmouseover = () => { div.style.background = "#111"; div.style.color = "#00FF00"; };
            div.onmouseout = () => { div.style.background = "transparent"; div.style.color = "#eee"; };
            res.appendChild(div);
        });
    }

    async function simulateTyping(word) {
        const input = document.querySelector(".selfTurn input");
        const form = document.querySelector(".selfTurn form");
        if (!input || input.parentElement.parentElement.hidden) return;
        input.value = "";
        input.focus();
        for (let i = 0; i < word.length; i++) {
            if (Math.random() * 100 < window.BPS.errorRate) {
                const chars = "abcdefghijklmnopqrstuvwxyz";
                const wrongChar = chars.charAt(Math.floor(Math.random() * chars.length));
                input.value += wrongChar;
                input.dispatchEvent(new Event('input', { bubbles: true }));
                await new Promise(r => setTimeout(r, window.BPS.delay + 30));
                input.value = input.value.slice(0, -1);
                input.dispatchEvent(new Event('input', { bubbles: true }));
                await new Promise(r => setTimeout(r, window.BPS.delay + 50));
            }
            input.value += word[i];
            input.dispatchEvent(new Event('input', { bubbles: true }));
            await new Promise(r => setTimeout(r, window.BPS.delay + (Math.random() * 10 - 5)));
        }
        setTimeout(() => form.dispatchEvent(new Event('submit', { bubbles: true })), 150);
    }

    function init() {
        createUI();
        loadDicts();
        const obs = new MutationObserver(() => {
            const el = document.querySelector(".syllable");
            const syl = el ? el.textContent.trim().toLowerCase() : "";
            if (syl && syl !== window.BPS.lastSyl) {
                window.BPS.lastSyl = syl;
                refreshMatches();
            }
        });
        const checkExist = setInterval(() => {
            const target = document.querySelector(".syllable");
            if (target) {
                obs.observe(target, { childList: true, characterData: true, subtree: true });
                clearInterval(checkExist);
            }
        }, 1000);
    }
    init();
})();