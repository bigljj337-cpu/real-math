document.addEventListener('DOMContentLoaded', () => {
    // --- 모바일 사이드바 토글 ---
    const sidebar = document.querySelector('.sidebar');
    const sidebarOverlay = document.getElementById('sidebar-overlay');
    const sidebarToggleBtn = document.getElementById('btn-sidebar-toggle');
    if (sidebarToggleBtn) {
        sidebarToggleBtn.addEventListener('click', () => {
            sidebar.classList.toggle('open');
            sidebarOverlay.classList.toggle('active');
        });
        sidebarOverlay.addEventListener('click', () => {
            sidebar.classList.remove('open');
            sidebarOverlay.classList.remove('active');
        });
    }

    // --- Navigation ---
    const navBtns = document.querySelectorAll('.nav-btn');
    const views = document.querySelectorAll('.view');
    
    function goToView(targetId) {
        views.forEach(v => {
            v.classList.remove('active');
            v.classList.add('hidden');
        });
        const tgt = document.getElementById(targetId);
        if(tgt) {
            tgt.classList.remove('hidden');
            tgt.classList.add('active');
        }

        navBtns.forEach(b => b.classList.remove('active'));
        let navBtn = document.getElementById(targetId.replace('view-', 'nav-'));
        if(navBtn) navBtn.classList.add('active');

        if(targetId === 'view-wrong') renderWrongGrid();
        if(targetId === 'view-game') initGame();
    }

    navBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            let targetView = e.target.id.replace('nav-', 'view-');
            goToView(targetView);
        });
    });

    const homeNav = document.getElementById('nav-home');
    if (homeNav) {
        homeNav.addEventListener('click', () => {
            goToView('view-menu');
            navBtns.forEach(b => b.classList.remove('active'));
        });
    }

    const menuCards = {
        worksheet: document.getElementById('card-worksheet'),
        game: document.getElementById('card-game'),
        wrong: document.getElementById('card-wrong')
    };
    if (menuCards.worksheet) {
        menuCards.worksheet.addEventListener('click', () => goToView('view-worksheet'));
        menuCards.game.addEventListener('click', () => goToView('view-game'));
        menuCards.wrong.addEventListener('click', () => goToView('view-wrong'));
    }

    // --- State ---
    let state = {
        op: '+',
        count: 12, // Fixed to 12
        digit1: 1, // 1 to 3
        digit2: 1, // 1 to 3
        stage: 1,  // 1: 가이드, 2: 구분선만, 3: 실전
        problems: [], 
        wrongNotes: []
    };

    // --- Sidebar Controls ---
    document.querySelectorAll('.btn-stage').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.btn-stage').forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            state.stage = parseInt(e.target.dataset.stage);
        });
    });

    document.querySelectorAll('.btn-op').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.btn-op').forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            state.op = e.target.dataset.op;
        });
    });
    
    document.getElementById('btn-generate').addEventListener('click', () => {
        state.digit1 = parseInt(document.getElementById('digit1-select').value);
        state.digit2 = parseInt(document.getElementById('digit2-select').value);
        generateWorksheet();
        document.getElementById('score-input').value = ''; // reset score
        if (sidebar) { sidebar.classList.remove('open'); sidebarOverlay.classList.remove('active'); }
    });
    
    document.getElementById('btn-print').addEventListener('click', () => window.print());

    // --- Generator ---
    const grid = document.getElementById('worksheet-grid');
    
    function getRandomByDigit(d) {
        if(d===1) return Math.floor(Math.random()*9)+1;
        if(d===2) return Math.floor(Math.random()*89)+10;
        if(d===3) return Math.floor(Math.random()*899)+100;
        return 1;
    }

    function generateWorksheet() {
        grid.innerHTML = '';
        state.problems = [];

        for(let i=0; i<state.count; i++) {
            let p = createSingleProblem(state.digit1, state.digit2, state.op);
            state.problems.push(p);
            
            // Build UI
            let el = document.createElement('div');
            el.className = 'v-prob-wrapper';
            el.innerHTML = buildVerticalMathHTML(p, i);
            grid.appendChild(el);
        }

        // Attach Hint Events
        document.querySelectorAll('.btn-hint-mini').forEach(b => {
            b.addEventListener('click', (e) => {
                let idx = e.target.dataset.index;
                openHintModal(state.problems[idx]);
            });
        });
    }

    function createSingleProblem(d1, d2, opChoice) {
        let n1, n2, ans, op = opChoice;
        
        n1 = getRandomByDigit(d1);
        n2 = getRandomByDigit(d2);

        if(op === '-' && n1 < n2) { 
            let t=n1; n1=n2; n2=t;
        } 
        
        if(op === '/') {
            // For neat division
            n2 = getRandomByDigit(Math.min(2, d2)); // divisor no bigger than 2 digits
            ans = getRandomByDigit(d1); // quotient
            n1 = n2 * ans;
        }

        if(op === '+') ans = n1 + n2;
        if(op === '-') ans = n1 - n2;
        if(op === '*') ans = n1 * n2;
        if(op === '/') ans = parseInt(n1 / n2);

        return { n1, n2, op, ans };
    }

    function buildVerticalMathHTML(p, index) {
        let opChar = p.op === '*' ? '×' : p.op === '/' ? '÷' : p.op;
        let stage = state.stage;

        // stage별 옵션
        // 1단계: carry칸 + 세로구분선 + trace(회색 정답)
        // 2단계: carry칸 + 세로구분선 (trace 없음)
        // 3단계: 아무것도 없음 (실전)
        let showTrace  = (stage === 1);
        let showCarry  = (stage === 1 || stage === 2);
        let showLines  = (stage === 1 || stage === 2);

        // 힌트버튼 - 1자리 수일 때만
        let isSimpleMath = (p.op === '/' && p.n2 <= 9 && p.ans <= 9) || (p.op !== '/' && p.n1 <= 9 && p.n2 <= 9);
        let hintBtn = isSimpleMath ? `<button class="btn-hint-mini" data-index="${index}">💡</button>` : '';

        // ── 나눗셈 ──
        if (p.op === '/') {
            let traceAns = showTrace ? `<div class="traced-ans">${p.ans}</div>` : '';

            return `
                <span class="prob-num-label">${index + 1}.</span>
                ${hintBtn}
                <div class="vertical-division">
                    <div class="div-top">
                        <div class="ans-wrapper div-ans-wrapper">
                            <input type="number" class="v-ans" id="ans-${index}" data-index="${index}">
                            ${traceAns}
                        </div>
                    </div>
                    <div class="div-bottom">
                        <span class="div-divisor">${p.n2}</span>
                        <div class="div-bracket">
                            <div class="div-proc-val">${p.n1}</div>
                        </div>
                    </div>
                </div>
            `;
        }

        // ── 덧셈 / 뺄셈 / 곱셈 ──
        // 자리수: 두 수 + 결과 중 최대
        let n1Str = String(p.n1);
        let n2Str = String(p.n2);
        let ansStr = String(p.ans);
        // 총 칸 수 = 정답 자리수 (결과가 가장 길 수 있으므로)
        let totalCols = Math.max(n1Str.length, n2Str.length, ansStr.length);
        // 연산 기호 열 포함하여 총 cols+1 (맨 왼쪽에 연산기호 자리)
        let totalSlots = totalCols + 1; // 연산기호 + 숫자들

        // 각 수를 오른쪽 정렬로 빈칸 채우기
        function makeCells(numStr, isOp, opChar, showDivider) {
            let padded = numStr.padStart(totalCols, ' ');
            let cells = '';
            // 연산기호 칸
            cells += `<div class="vc${showDivider ? ' vc-op' : ''}">${isOp ? opChar : ''}</div>`;
            // 숫자 칸들
            for (let i = 0; i < totalCols; i++) {
                let ch = padded[i];
                let divClass = showDivider ? ' vc-border' : '';
                cells += `<div class="vc${divClass}">${ch === ' ' ? '' : ch}</div>`;
            }
            return cells;
        }

        // carry 칸 행 (연산기호 자리 + 숫자 자리들)
        let carryRowHtml = '';
        if (showCarry) {
            let boxes = `<div class="vc"></div>`; // 연산기호 자리는 빈칸
            for (let i = 0; i < totalCols; i++) {
                let divClass = showLines ? ' vc-border' : '';
                boxes += `<div class="vc${divClass}"><input type="text" maxlength="1" class="carry-box"></div>`;
            }
            carryRowHtml = `<div class="vrow carry-row">${boxes}</div>`;
        }

        // 답 입력 행
        let ansRowHtml = (() => {
            let traceHtml = showTrace ? `<div class="traced-ans" style="letter-spacing:0;">${p.ans}</div>` : '';
            let cells = `<div class="vc"></div>`; // 연산기호 자리
            for (let i = 0; i < totalCols; i++) {
                let divClass = showLines ? ' vc-border' : '';
                cells += `<div class="vc${divClass}"></div>`;
            }
            // 정답입력은 전체 width span
            return `
                <div class="vrow ans-wrapper" style="position:relative;">
                    <input type="number" class="v-ans" id="ans-${index}" data-index="${index}">
                    ${traceHtml}
                </div>`;
        })();

        return `
            <span class="prob-num-label">${index + 1}.</span>
            ${hintBtn}
            <div class="vertical-math">
                ${carryRowHtml}
                <div class="vrow">${makeCells(n1Str, false, '', showLines)}</div>
                <div class="vrow">${makeCells(n2Str, true, opChar, showLines)}</div>
                <div class="v-divider"></div>
                ${ansRowHtml}
            </div>
        `;
    }

    // --- Grading ---
    document.getElementById('btn-grade').addEventListener('click', () => {
        if(state.problems.length === 0) return alert('문제를 먼저 생성해주세요!');
        let correctCount = 0;
        
        state.problems.forEach((p, i) => {
            let inputField = document.getElementById(`ans-${i}`);
            let wrapper = inputField.closest('.v-prob-wrapper');
            let userVal = parseInt(inputField.value);
            
            wrapper.classList.remove('correct', 'wrong');

            if(userVal === p.ans) {
                correctCount++;
                wrapper.classList.add('correct');
            } else {
                wrapper.classList.add('wrong');
                // add to wrong notes ONLY
                let exists = state.wrongNotes.find(w => w.n1 === p.n1 && w.n2 === p.n2 && w.op === p.op);
                if(!exists) state.wrongNotes.push({...p});
            }
        });

        let finalScore = Math.round((correctCount / state.count) * 100);
        document.getElementById('score-input').value = finalScore + '점';
        alert(`채점이 완료되었습니다! ${state.count}문제 중 ${correctCount}문제를 맞췄어요. 틀린 문제는 오답노트에 추가되었습니다.`);
    });

    // Hide trace on typing
    document.addEventListener('input', (e) => {
        if(e.target.classList.contains('v-ans')) {
            let trace = e.target.nextElementSibling;
            if(trace && trace.classList.contains('traced-ans')) {
                trace.style.opacity = e.target.value !== '' ? '0' : '0.2';
            }
        }
    });

    // --- Initial Generation ---
    generateWorksheet();

    // --- Hint System (Modal + TTS) ---
    const hintModal = document.getElementById('hint-modal');
    const hintVisuals = document.getElementById('hint-visuals');
    const hintText = document.getElementById('hint-text');

    function openHintModal(p) {
        hintModal.classList.remove('hidden');
        renderHintVisuals(p);
    }
    
    document.getElementById('btn-close-hint').addEventListener('click', () => {
        hintModal.classList.add('hidden');
        window.speechSynthesis.cancel();
    });

    function renderHintVisuals(p) {
        hintVisuals.innerHTML = '';
        hintVisuals.style.flexDirection = 'row';
        let msg = '';
        if(p.op === '+') {
            msg = `사탕이 ${p.n1}개, 다시 ${p.n2}개가 생겼어요. 사탕(그림)을 눌러서 세어보세요!`;
            let total = p.n1 + p.n2;
            for(let i=0; i<total; i++) {
                let img = document.createElement('img');
                img.src = 'assets/candy_icon.png';
                img.className = 'hint-item';
                img.addEventListener('click', () => {
                    // 사탕 클릭하면 순서에 맞는 숫자로 바뀜
                    img.outerHTML = `<div class="hint-item number-mode">${i + 1}</div>`;
                });
                hintVisuals.appendChild(img);
            }
        } else if(p.op === '-') {
            msg = `사탕이 ${p.n1}개 있었는데, ${p.n2}개를 먹어야 해요. 마우스로 사탕을 ${p.n2}번 클릭해서 먹어보세요!`;
            let eatenCount = 0;
            for(let i=0; i<p.n1; i++) {
                let img = document.createElement('img');
                img.src = 'assets/candy_icon.png';
                img.className = 'hint-item';
                img.addEventListener('click', () => {
                    if (eatenCount < p.n2) {
                        eatenCount++;
                        // 먹은 사탕은 빨간색 X로 변경
                        img.outerHTML = `<div class="hint-item number-mode" style="background:#f1f5f9; color:#ef4444;">❌</div>`;
                        
                        if (eatenCount === p.n2) {
                            setTimeout(() => {
                                hintText.innerText = `다 먹었어요! 남은 사탕은 모두 몇 개일까요? (세어보세요!)`;
                                // 남은 사탕에 초록색 1, 2, 3... 번호 매기기
                                let remainCount = 1;
                                document.querySelectorAll('#hint-visuals .hint-item:not(.number-mode)').forEach(el => {
                                    el.outerHTML = `<div class="hint-item number-mode">${remainCount++}</div>`;
                                });
                            }, 300);
                        }
                    }
                });
                hintVisuals.appendChild(img);
            }
        } else if(p.op === '*') {
            msg = `사탕 상자가 ${p.n2}개 있어요. 한 상자에 사탕이 ${p.n1}개씩 들어있대요. 상자를 클릭해서 열어보세요!`;
            let openedCount = 0;
            for(let i=0; i<p.n2; i++) {
                let box = document.createElement('div');
                box.style.cssText = "width:60px; height:60px; background:#e2e8f0; border-radius:10px; display:flex; align-items:center; justify-content:center; cursor:pointer; font-size:2rem; flex-wrap:wrap; gap:2px; padding:5px;";
                box.innerText = "🎁";
                
                box.addEventListener('click', function() {
                    if(!box.dataset.opened) {
                        box.dataset.opened = 'true';
                        openedCount++;
                        box.innerHTML = '';
                        box.style.background = '#f8fafc';
                        box.style.border = '2px dashed #cbd5e1';
                        // 상자에 n1개 사탕 넣기
                        for(let j=0; j<p.n1; j++) {
                            let img = document.createElement('img');
                            img.src = 'assets/candy_icon.png';
                            img.style.cssText = "width:20px; height:20px;";
                            box.appendChild(img);
                        }
                        
                        if(openedCount === p.n2) {
                            setTimeout(() => {
                                hintText.innerText = `다 열었어요! 사탕은 모두 몇 개일까요? (세어보세요!)`;
                                let remainCount = 1;
                                document.querySelectorAll('#hint-visuals img').forEach(img => {
                                    img.outerHTML = `<div class="hint-item number-mode" style="width:20px;height:20px;font-size:0.8rem;padding:2px;margin:1px;flex-shrink:0;">${remainCount++}</div>`;
                                });
                            }, 500);
                        }
                    }
                });
                hintVisuals.appendChild(box);
            }
        } else if(p.op === '/') {
            msg = `사탕 ${p.n1}개를 ${p.n2}개의 접시에 똑같이 나누어 보아요. 위쪽 사탕을 클릭하면 접시에 예쁘게 담깁니다!`;
            hintVisuals.style.flexDirection = 'column';
            
            let containerTop = document.createElement('div');
            containerTop.style.cssText = "display:flex; flex-wrap:wrap; gap:5px; justify-content:center; margin-bottom:15px; width:100%; border-bottom:2px solid #e2e8f0; padding-bottom:15px; cursor:pointer;";
            
            let containerBottom = document.createElement('div');
            containerBottom.style.cssText = "display:flex; flex-wrap:wrap; gap:10px; justify-content:center; width:100%;";
            
            hintVisuals.appendChild(containerTop);
            hintVisuals.appendChild(containerBottom);
            
            // Generate plates
            let plates = [];
            for(let i=0; i<p.n2; i++) {
                let plate = document.createElement('div');
                plate.style.cssText = "width:60px; min-height:60px; border:3px solid var(--primary); border-radius:50%; display:flex; flex-wrap:wrap; align-content:center; justify-content:center; gap:2px; padding:5px;";
                plates.push(plate);
                containerBottom.appendChild(plate);
            }
            
            let movedCount = 0;
            // Generate candies to share
            for(let i=0; i<p.n1; i++) {
                let img = document.createElement('img');
                img.src = 'assets/candy_icon.png';
                img.style.cssText = "width:25px; height:25px;";
                img.id = `div-c-${i}`;
                containerTop.appendChild(img);
            }
            
            containerTop.addEventListener('click', () => {
                if(movedCount < p.n1) {
                    // move up to p.n2 candies per click
                    for(let i=0; i<p.n2; i++) {
                        if(movedCount >= p.n1) break;
                        let cand = document.getElementById(`div-c-${movedCount}`);
                        if(cand) cand.style.opacity = '0.1'; // 윗쪽 사탕은 투명하게만
                        
                        let newImg = document.createElement('img');
                        newImg.src = 'assets/candy_icon.png';
                        newImg.style.cssText = "width:20px; height:20px;";
                        plates[i].appendChild(newImg); // 접시에 하나씩
                        
                        movedCount++;
                    }
                    
                    if(movedCount === p.n1) {
                        setTimeout(() => {
                            hintText.innerText = `다 나누었어요! 첫번째 접시에 사탕이 몇 개씩 담겼나요?`;
                            let remainCount = 1;
                            plates[0].querySelectorAll('img').forEach(img => {
                                img.outerHTML = `<div class="hint-item number-mode" style="width:20px;height:20px;font-size:0.8rem;padding:2px;margin:1px;flex-shrink:0;">${remainCount++}</div>`;
                            });
                        }, 500);
                    }
                }
            });
        }
        hintText.innerText = msg;
    }

    document.getElementById('btn-play-voice').addEventListener('click', () => {
        window.speechSynthesis.cancel();
        let u = new SpeechSynthesisUtterance(hintText.innerText);
        u.lang = 'ko-KR'; u.pitch = 1.6; u.rate = 0.9;
        window.speechSynthesis.speak(u);
    });

    // --- Wrong Notes ---
    function renderWrongGrid() {
        const wg = document.getElementById('wrong-grid');
        wg.innerHTML = '';
        if(state.wrongNotes.length === 0) {
            wg.innerHTML = '<h3 style="grid-column: span 4;">와우! 틀린 문제가 하나도 없어요! 🌟</h3>';
            return;
        }

        state.wrongNotes.forEach((p, i) => {
            let el = document.createElement('div');
            el.className = 'v-prob-wrapper';
            // Disable traces on wrong notes
            let opChar = p.op === '*' ? '×' : p.op === '/' ? '÷' : p.op;
            let isSimpleMath = (p.op === '/' && p.n2 <= 9 && p.ans <= 9) || (p.op !== '/' && p.n1 <= 9 && p.n2 <= 9);
            let hintBtn = isSimpleMath ? `<button class="btn-hint-mini" onclick="openHintModal(state.wrongNotes[${i}])">💡</button>` : '';

            if (p.op === '/') {
                el.innerHTML = `
                    <span class="prob-num-label">다시.</span>
                    ${hintBtn}
                    <div class="vertical-division">
                        <div class="div-top">
                            <div class="ans-wrapper div-ans-wrapper">
                                <input type="number" class="v-ans" style="background:#fff0f6;">
                            </div>
                        </div>
                        <div class="div-bottom">
                            <span class="div-divisor">${p.n2}</span>
                            <div class="div-bracket"><span class="v-num">${p.n1}</span></div>
                        </div>
                    </div>
                `;
            } else {
                el.innerHTML = `
                    <span class="prob-num-label">다시.</span>
                    ${hintBtn}
                    <div class="vertical-math">
                        <div class="carry-row"><input type="text" maxlength="1" class="carry-box"></div>
                        <div class="math-row"><span class="v-num">${p.n1}</span></div>
                        <div class="math-row"><span class="v-op">${opChar}</span><span class="v-num">${p.n2}</span></div>
                        <div class="v-divider"></div>
                        <div class="ans-wrapper"><input type="number" class="v-ans" style="background:#fff0f6;"></div>
                    </div>
                `;
            }
            wg.appendChild(el);
        });
    }

    // --- Mini Games Engine ---
    const gameArea = document.getElementById('game-area');
    const gameTimer = document.getElementById('game-timer');
    const gameInfo = document.getElementById('game-info');
    let gameLoopRef = null;
    let spawnIntervalRef = null;
    let timerRef = null;

    function clearGame() {
        if(gameLoopRef) cancelAnimationFrame(gameLoopRef);
        if(spawnIntervalRef) clearInterval(spawnIntervalRef);
        if(timerRef) clearInterval(timerRef);
        gameArea.innerHTML = '';
        gameArea.classList.remove('snowball-cursor');
    }

    function showGameResultLayer(htmlContent, onSubmit) {
        let overlay = document.createElement('div');
        overlay.style.cssText = "position:absolute; top:0; left:0; width:100%; height:100%; background:rgba(255,255,255,0.95); z-index:100; display:flex; flex-direction:column; align-items:center; justify-content:center; padding:20px; box-sizing:border-box;";
        
        let contentBox = document.createElement('div');
        contentBox.style.cssText = "background:white; border:4px solid var(--primary); border-radius:20px; padding:40px; box-shadow:0 20px 40px rgba(0,0,0,0.2); min-width:500px; text-align:center;";
        contentBox.innerHTML = htmlContent;
        
        overlay.appendChild(contentBox);
        gameArea.appendChild(overlay);

        let input = contentBox.querySelector('input');
        if(input) input.focus();

        let btn = contentBox.querySelector('.btn-submit-ans');
        if(btn) {
            const submitHandler = () => {
                if(input && input.value !== '') onSubmit(parseInt(input.value), overlay, contentBox);
            };
            btn.addEventListener('click', submitHandler);
            if(input) {
                input.addEventListener('keydown', (e) => {
                    if(e.key === 'Enter') submitHandler();
                });
            }
        }
    }

    function initAddGame() {
        clearGame();
        let caught = {100:0, 10:0, 1:0};
        let isPlaying = true;
        let timeLeft = 15;
        gameInfo.innerText = "➕ 하늘에서 떨어지는 동전을 쏙쏙 받으세요!";
        gameTimer.innerText = `${timeLeft}초`;

        let player = document.createElement('div');
        player.className = 'player-bucket';
        gameArea.appendChild(player);

        // Player Follow Mouse (transform 기반 - GPU 가속, 끊김 없음)
        let mouseX = gameArea.clientWidth / 2;
        gameArea.addEventListener('mousemove', (e) => {
            if(!isPlaying) return;
            let rect = gameArea.getBoundingClientRect();
            mouseX = Math.max(60, Math.min(rect.width - 60, e.clientX - rect.left));
            player.style.transform = `translateX(${mouseX - 60}px)`;
        });

        gameArea.addEventListener('touchmove', (e) => {
            e.preventDefault();
            if(!isPlaying) return;
            let rect = gameArea.getBoundingClientRect();
            mouseX = Math.max(60, Math.min(rect.width - 60, e.touches[0].clientX - rect.left));
            player.style.transform = `translateX(${mouseX - 60}px)`;
        }, { passive: false });

        // Spawn Coins
        let coins = [];
        const coinTypes = [1, 10, 100];
        spawnIntervalRef = setInterval(() => {
            if(!isPlaying) return;
            let type = coinTypes[Math.floor(Math.random() * coinTypes.length)];
            let coin = document.createElement('div');
            coin.className = `game-coin coin-${type}`;
            coin.innerText = type;
            coin.dataset.type = type;
            coin.style.left = `${Math.random() * (gameArea.clientWidth - 50)}px`;
            coin.style.top = `-50px`;
            gameArea.appendChild(coin);
            coins.push({ el: coin, y: -50, speed: Math.random() * 3 + 2.5 });
        }, 700);

        // Game Loop
        function loop() {
            if(!isPlaying) return;
            
            let pRect = player.getBoundingClientRect();
            let aRect = gameArea.getBoundingClientRect();

            for(let i=coins.length-1; i>=0; i--) {
                let c = coins[i];
                c.y += c.speed;
                c.el.style.top = `${c.y}px`;

                let cRect = c.el.getBoundingClientRect();

                // Collision Detection
                if(cRect.bottom > pRect.top && cRect.top < pRect.bottom &&
                   cRect.right > pRect.left && cRect.left < pRect.right) {
                    caught[c.el.dataset.type]++;
                    c.el.remove();
                    coins.splice(i, 1);
                } else if(c.y > aRect.height) {
                    c.el.remove();
                    coins.splice(i, 1);
                }
            }
            gameLoopRef = requestAnimationFrame(loop);
        }
        loop();

        // Timer
        timerRef = setInterval(() => {
            timeLeft--;
            gameTimer.innerText = `${timeLeft}초`;
            if(timeLeft <= 0) {
                isPlaying = false;
                if(gameLoopRef) cancelAnimationFrame(gameLoopRef);
                if(spawnIntervalRef) clearInterval(spawnIntervalRef);
                clearInterval(timerRef);
                
                let total100 = caught[100]*100;
                let total10 = caught[10]*10;
                let total1 = caught[1]*1;
                let sum = total100 + total10 + total1;
                
                let html = `
                    <h2 style="font-size:2.5rem; color:var(--primary); margin-bottom:20px;">🎉 덧셈 암산 미션!</h2>
                    <p style="font-size:1.5rem; margin-bottom:20px;">100원 <b>${caught[100]}</b>개, 10원 <b>${caught[10]}</b>개, 1원 <b>${caught[1]}</b>개를 받았습니다.</p>
                    <div style="display:flex; justify-content:center; margin-bottom:30px;">
                        <div style="font-size:2.5rem; letter-spacing:5px; display:flex; flex-direction:column; align-items:flex-end;">
                            ${total100 > 0 ? `<div>${total100}</div>` : '<div>0</div>'}
                            ${total10 > 0 ? `<div>${total10}</div>` : '<div>0</div>'}
                            <div style="border-bottom:3px solid #000; display:flex; gap:15px; padding-bottom:5px; margin-bottom:5px;">
                                <span>+</span><span>${total1 > 0 ? total1 : '0'}</span>
                            </div>
                        </div>
                    </div>
                    <div>
                        <input type="number" style="font-size:2rem; width:150px; text-align:center; padding:10px; border:3px solid #cbd5e1; border-radius:10px; margin-right:10px;">
                        <button class="btn-submit-ans" style="font-size:2rem; padding:10px 30px; background:var(--success); color:white; border:none; border-radius:10px; cursor:pointer;">확인</button>
                    </div>
                `;
                
                showGameResultLayer(html, (ans, overlay, contentBox) => {
                    if(ans === sum) {
                        contentBox.innerHTML = `
                            <h2 style="font-size:3rem; color:var(--success); margin-bottom:20px;">🎉 대단해요! 정답!</h2>
                            <button class="btn-back" style="font-size:1.5rem; padding:10px 30px; background:var(--primary); color:white; border:none; border-radius:10px; cursor:pointer;">돌아가기</button>
                        `;
                        contentBox.querySelector('.btn-back').addEventListener('click', initGame);
                    } else {
                        let input = contentBox.querySelector('input');
                        input.style.border = '3px solid #ef4444';
                        input.style.backgroundColor = '#fef2f2';
                    }
                });
            }
        }, 1000);
    }

    function initSubGame() {
        clearGame();
        let isPlaying = true;
        let timeLeft = 10;
        gameInfo.innerText = "➖ 요리조리 피하는 눈사람을 빠르게 클릭해 맞춰보세요!";
        gameTimer.innerText = `${timeLeft}초`;
        gameArea.classList.add('snowball-cursor');

        let totalEnemies = Math.floor(Math.random() * 8) + 8; // 8 to 15
        let hitCount = 0;
        let enemies = [];

        for(let i=0; i<totalEnemies; i++) {
            let enemy = document.createElement('div');
            enemy.className = 'enemy-snow';
            enemy.innerText = '⛄️';
            
            let ex = Math.random() * (gameArea.clientWidth - 80) + 10;
            let ey = Math.random() * (gameArea.clientHeight - 80) + 10;
            enemy.style.left = `${ex}px`;
            enemy.style.top = `${ey}px`;
            
            enemy.addEventListener('mousedown', () => {
                if(isPlaying && !enemy.classList.contains('hit')) {
                    enemy.classList.add('hit');
                    enemy.innerText = '❄️';
                    hitCount++;
                }
            });
            enemy.addEventListener('touchstart', (e) => {
                e.preventDefault();
                if(isPlaying && !enemy.classList.contains('hit')) {
                    enemy.classList.add('hit');
                    enemy.innerText = '❄️';
                    hitCount++;
                }
            }, { passive: false });
            gameArea.appendChild(enemy);
            enemies.push({
                el: enemy, x: ex, y: ey,
                vx: (Math.random() > 0.5 ? 1 : -1) * (Math.random() * 3 + 2),
                vy: (Math.random() > 0.5 ? 1 : -1) * (Math.random() * 3 + 2)
            });
        }
        
        // Snowman Movement Loop
        function subLoop() {
            if(!isPlaying) return;
            let aRect = gameArea.getBoundingClientRect();
            enemies.forEach(e => {
                if(!e.el.classList.contains('hit')) {
                    e.x += e.vx; e.y += e.vy;
                    if(e.x < 0 || e.x > aRect.width - 80) e.vx *= -1;
                    if(e.y < 0 || e.y > aRect.height - 80) e.vy *= -1;
                    e.el.style.left = `${e.x}px`;
                    e.el.style.top = `${e.y}px`;
                }
            });
            gameLoopRef = requestAnimationFrame(subLoop);
        }
        subLoop();

        timerRef = setInterval(() => {
            timeLeft--;
            gameTimer.innerText = `${timeLeft}초`;
            if(timeLeft <= 0 || hitCount === totalEnemies) {
                isPlaying = false;
                if(gameLoopRef) cancelAnimationFrame(gameLoopRef);
                clearInterval(timerRef);
                
                let html = `
                    <h2 style="font-size:2.5rem; color:#3b82f6; margin-bottom:20px;">⛄️ 눈싸움 결과!</h2>
                    <p style="font-size:1.5rem; margin-bottom:20px; line-height:1.6;">
                        상대팀은 모두 <b>${totalEnemies}</b>명이었습니다.<br>
                        그 중 당신이 눈덩이로 <b>${hitCount}</b>명을 쓰러뜨렸습니다.<br>
                        그럼 남은 상대팀은 몇 명일까요?
                    </p>
                    <div style="font-size:3rem; font-weight:bold; letter-spacing:5px; margin-bottom:30px;">
                        ${totalEnemies} - ${hitCount} = ?
                    </div>
                    <div>
                        <input type="number" style="font-size:2rem; width:150px; text-align:center; padding:10px; border:3px solid #cbd5e1; border-radius:10px; margin-right:10px;">
                        <button class="btn-submit-ans" style="font-size:2rem; padding:10px 30px; background:#3b82f6; color:white; border:none; border-radius:10px; cursor:pointer;">확인</button>
                    </div>
                `;
                
                showGameResultLayer(html, (ans, overlay, contentBox) => {
                    if(ans === totalEnemies - hitCount) {
                        contentBox.innerHTML = `
                            <h2 style="font-size:3rem; color:#3b82f6; margin-bottom:20px;">🎉 딩동댕! 정확합니다!</h2>
                            <button class="btn-back" style="font-size:1.5rem; padding:10px 30px; background:var(--primary); color:white; border:none; border-radius:10px; cursor:pointer;">돌아가기</button>
                        `;
                        contentBox.querySelector('.btn-back').addEventListener('click', initGame);
                    } else {
                        let input = contentBox.querySelector('input');
                        input.style.border = '3px solid #ef4444';
                        input.style.backgroundColor = '#fef2f2';
                    }
                });
            }
        }, 1000);
    }

    function initGame() {
        clearGame();
        gameInfo.innerText = "어떤 게임을 해볼까요?";
        gameTimer.innerText = "";
        
        // 메인 영역 한가운데 버튼 표시
        gameArea.innerHTML = `
            <div style="width:100%; height:100%; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:25px;">
                <button id="btn-start-add" style="background:var(--success); color:white; border:none; font-size:2rem; padding: 20px 40px; border-radius: 12px; box-shadow: 0 8px 15px rgba(0,0,0,0.1); cursor:pointer; font-weight:bold; transition:transform 0.2s;">➕ 돈 받기 게임</button>
                <button id="btn-start-sub" style="background:#3b82f6; color:white; border:none; font-size:2rem; padding: 20px 40px; border-radius: 12px; box-shadow: 0 8px 15px rgba(0,0,0,0.1); cursor:pointer; font-weight:bold; transition:transform 0.2s;">➖ 눈싸움 게임</button>
            </div>
        `;
        
        document.getElementById('btn-start-add').addEventListener('click', initAddGame);
        document.getElementById('btn-start-sub').addEventListener('click', initSubGame);
    }
});
