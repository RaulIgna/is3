// Simulator Examene - IS3 Quiz Logic (One-at-a-time Flow)

// State Management
let questions = [...QUESTIONS]; // Default copy of questions
let currentIndex = 0; // Current question index (0 to questions.length)
let userAnswers = {}; // { qNum: [letter1, letter2] }
let checkedQuestions = new Set(); // Set of qNums that have been checked

// DOM Elements
const quizContainer = document.getElementById('quiz-container');
const totalCountEl = document.getElementById('total-count');
const answeredCountEl = document.getElementById('answered-count');
const correctCountEl = document.getElementById('correct-count');
const scorePercentageEl = document.getElementById('score-percentage');
const globalProgressBar = document.getElementById('global-progress');
const btnShuffle = document.getElementById('btn-shuffle');
const btnReset = document.getElementById('btn-reset');

// Initialize Quiz
function init() {
    loadProgress();
    bindEvents();
    updateStats();
    renderCurrentState();
    
    // Hide search input and tab controls as they are not needed in this flow
    const searchBox = document.querySelector('.search-box');
    if (searchBox) searchBox.style.display = 'none';
    const tabsContainer = document.querySelector('.tabs-container');
    if (tabsContainer) tabsContainer.style.display = 'none';
}

// Bind Events
function bindEvents() {
    btnShuffle.addEventListener('click', () => {
        if (confirm('Vrei să amesteci întrebările și să începi testul de la început?')) {
            shuffleQuestionsList();
        }
    });

    btnReset.addEventListener('click', () => {
        if (confirm('Ești sigur că vrei să resetezi toate răspunsurile și progresul?')) {
            resetQuiz();
        }
    });

    // Keyboard navigation
    document.addEventListener('keydown', (e) => {
        const activeCard = document.querySelector('.question-card');
        if (!activeCard) return;

        const isChecked = activeCard.classList.contains('checked');
        const qNum = questions[currentIndex]?.number;

        if (e.key === 'Enter' || e.key === ' ') {
            // Space or Enter key triggers action
            e.preventDefault();
            if (isChecked) {
                // Go to next question
                goToNextQuestion();
            } else {
                // Verify answer
                const selected = userAnswers[qNum] || [];
                if (selected.length > 0) {
                    checkQuestion(qNum);
                }
            }
        } else if (e.key === 'ArrowRight' && isChecked) {
            // ArrowRight goes to next question if checked
            goToNextQuestion();
        }
        
        // Option shortcuts: A, B, C, D keys
        if (!isChecked && qNum) {
            const key = e.key.toLowerCase();
            if (['a', 'b', 'c', 'd'].includes(key)) {
                const q = questions[currentIndex];
                const isMultiple = q.correct.length > 1;
                handleOptionSelect(qNum, key, isMultiple);
            }
        }
    });
}

// Check if a question is correctly answered
function isQuestionCorrect(qNum) {
    const q = QUESTIONS.find(x => x.number === qNum);
    if (!q) return false;
    
    const selected = userAnswers[qNum] || [];
    const correct = q.correct;
    
    if (selected.length !== correct.length) return false;
    return selected.every(letter => correct.includes(letter));
}

// Check if a question is partially correct (for multiple choices)
function getCorrectSelectionsCount(qNum) {
    const q = QUESTIONS.find(x => x.number === qNum);
    if (!q) return { correctSelected: 0, incorrectSelected: 0, totalCorrect: 0 };
    
    const selected = userAnswers[qNum] || [];
    const correct = q.correct;
    
    let correctSelected = 0;
    let incorrectSelected = 0;
    
    selected.forEach(letter => {
        if (correct.includes(letter)) {
            correctSelected++;
        } else {
            incorrectSelected++;
        }
    });
    
    return {
        correctSelected,
        incorrectSelected,
        totalCorrect: correct.length
    };
}

// Update Header Statistics
function updateStats() {
    const total = questions.length;
    const answered = checkedQuestions.size;
    
    let correct = 0;
    checkedQuestions.forEach(qNum => {
        if (isQuestionCorrect(qNum)) {
            correct++;
        }
    });

    const percent = answered > 0 ? Math.round((correct / answered) * 100) : 0;
    const progressPercent = Math.round((currentIndex / total) * 100);

    totalCountEl.textContent = total;
    answeredCountEl.textContent = answered;
    correctCountEl.textContent = correct;
    scorePercentageEl.textContent = `${percent}%`;
    globalProgressBar.style.width = `${progressPercent}%`;
}

// Render either the question or the final score screen
function renderCurrentState() {
    if (currentIndex >= questions.length) {
        renderResultsScreen();
    } else {
        renderQuestionCard(questions[currentIndex]);
    }
}

// Render Question Card
function renderQuestionCard(q) {
    quizContainer.innerHTML = '';
    
    const isMultiple = q.correct.length > 1;
    const isChecked = checkedQuestions.has(q.number);
    const selectedOptions = userAnswers[q.number] || [];

    // Create Card container
    const card = document.createElement('div');
    card.className = `question-card ${isChecked ? 'checked' : ''}`;
    card.id = `card-${q.number}`;

    // Header info (Question number in index sequence)
    const header = document.createElement('div');
    header.className = 'card-header';
    
    const qNumBadge = document.createElement('span');
    qNumBadge.className = 'q-number';
    qNumBadge.textContent = currentIndex + 1; // Show current index as visual question number
    
    const qText = document.createElement('div');
    qText.className = 'q-text';
    qText.innerHTML = `
        ${q.text}
        <div>
            <span class="q-type-indicator">${isMultiple ? 'Alegere multiplă (mai multe variante corecte)' : 'Alegere simplă (un singur răspuns corect)'}</span>
        </div>
    `;
    
    header.appendChild(qNumBadge);
    header.appendChild(qText);
    card.appendChild(header);

    // Options List
    const optionsList = document.createElement('div');
    optionsList.className = 'options-list';

    q.options.forEach(opt => {
        const isSelected = selectedOptions.includes(opt.letter);
        const optionItem = document.createElement('label');
        optionItem.className = `option-item ${isSelected ? 'selected' : ''}`;
        
        // Result highlight classes if checked
        if (isChecked) {
            const isOptCorrect = q.correct.includes(opt.letter);
            if (isOptCorrect && isSelected) {
                optionItem.classList.add('result-correct-selected');
            } else if (!isOptCorrect && isSelected) {
                optionItem.classList.add('result-incorrect-selected');
            } else if (isOptCorrect && !isSelected) {
                optionItem.classList.add('result-correct-unselected');
            }
        }

        const input = document.createElement('input');
        input.type = isMultiple ? 'checkbox' : 'radio';
        input.name = `question-${q.number}`;
        input.value = opt.letter;
        input.checked = isSelected;
        input.disabled = isChecked;

        input.addEventListener('change', () => {
            handleOptionSelect(q.number, opt.letter, isMultiple);
            
            // Single choice auto-check flow for frictionless user experience
            if (!isMultiple && !isChecked) {
                // Slight delay to see selection before automatic validation
                setTimeout(() => {
                    checkQuestion(q.number);
                }, 150);
            }
        });

        const letterBadge = document.createElement('span');
        letterBadge.className = 'opt-letter';
        letterBadge.textContent = opt.letter;

        const textSpan = document.createElement('span');
        textSpan.className = 'opt-text';
        textSpan.textContent = opt.text;

        optionItem.appendChild(input);
        optionItem.appendChild(letterBadge);
        optionItem.appendChild(textSpan);
        optionsList.appendChild(optionItem);
    });

    card.appendChild(optionsList);

    // Feedback and check status
    if (isChecked) {
        const feedbackBox = document.createElement('div');
        const stats = getCorrectSelectionsCount(q.number);
        const isFullyCorrect = stats.correctSelected === stats.totalCorrect && stats.incorrectSelected === 0;
        
        if (isFullyCorrect) {
            feedbackBox.className = 'feedback-box success';
            feedbackBox.innerHTML = `
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
                Răspuns corect!
            `;
        } else if (stats.correctSelected > 0 && stats.incorrectSelected === 0) {
            feedbackBox.className = 'feedback-box partial';
            feedbackBox.innerHTML = `
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>
                Parțial corect! Ai selectat ${stats.correctSelected} din ${stats.totalCorrect} răspunsuri corecte.
            `;
        } else {
            feedbackBox.className = 'feedback-box danger';
            feedbackBox.innerHTML = `
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                Răspuns incorect!
            `;
        }
        card.appendChild(feedbackBox);
    }

    // Actions Button Panel
    const actions = document.createElement('div');
    actions.className = 'card-actions';

    if (!isChecked) {
        // Only show verify button if multiple choice (single choice auto-checks)
        if (isMultiple) {
            const btnVerify = document.createElement('button');
            btnVerify.className = 'btn btn-primary';
            btnVerify.textContent = 'Verifică';
            btnVerify.disabled = selectedOptions.length === 0;
            btnVerify.addEventListener('click', () => {
                checkQuestion(q.number);
            });
            actions.appendChild(btnVerify);
        } else {
            // Single choice fallback helper description
            const hint = document.createElement('span');
            hint.style.color = 'var(--text-muted)';
            hint.style.fontSize = '0.8rem';
            hint.textContent = 'Alege un răspuns pentru a verifica';
            actions.appendChild(hint);
        }
    } else {
        // Checked state - show Next Question button
        const btnNext = document.createElement('button');
        btnNext.className = 'btn btn-primary';
        btnNext.innerHTML = `
            ${currentIndex === questions.length - 1 ? 'Finalizează Testul' : 'Următoarea Întrebare'}
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg>
        `;
        btnNext.addEventListener('click', () => {
            goToNextQuestion();
        });
        actions.appendChild(btnNext);
    }

    card.appendChild(actions);
    quizContainer.appendChild(card);

    // Render Keyboard Hints below the card
    renderKeyboardHints(isChecked, isMultiple);
}

// Render Results Screen
function renderResultsScreen() {
    quizContainer.innerHTML = '';

    const total = questions.length;
    let correct = 0;
    checkedQuestions.forEach(qNum => {
        if (isQuestionCorrect(qNum)) {
            correct++;
        }
    });

    const percent = Math.round((correct / total) * 100);

    const resultCard = document.createElement('div');
    resultCard.className = 'empty-state';
    resultCard.style.padding = '40px';
    resultCard.style.gap = '25px';

    // Visual score circle
    const scoreCircle = document.createElement('div');
    scoreCircle.style.width = '120px';
    scoreCircle.style.height = '120px';
    scoreCircle.style.borderRadius = '50%';
    scoreCircle.style.display = 'flex';
    scoreCircle.style.flexDirection = 'column';
    scoreCircle.style.alignItems = 'center';
    scoreCircle.style.justifyContent = 'center';
    scoreCircle.style.border = '4px solid ' + (percent >= 50 ? 'var(--success)' : 'var(--danger)');
    scoreCircle.style.background = percent >= 50 ? 'var(--success-bg)' : 'var(--danger-bg)';
    scoreCircle.innerHTML = `
        <span style="font-size: 2rem; font-weight: 800; color: ${percent >= 50 ? 'var(--success-text)' : 'var(--danger-text)'}">${percent}%</span>
        <span style="font-size: 0.75rem; color: var(--text-muted); font-weight: bold;">SCOR</span>
    `;

    const title = document.createElement('h3');
    title.textContent = percent >= 50 ? 'Felicitări! Test Completat' : 'Test Completat';
    title.style.fontSize = '1.6rem';

    const text = document.createElement('p');
    text.innerHTML = `Ai răspuns corect la <strong>${correct}</strong> din cele <strong>${total}</strong> de întrebări.<br>Poți reîncepe oricând pentru a exersa din nou.`;
    text.style.lineHeight = '1.6';

    const btnRestart = document.createElement('button');
    btnRestart.className = 'btn btn-primary';
    btnRestart.style.padding = '14px 30px';
    btnRestart.innerHTML = `
        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"></path></svg>
        Reîncepe Simulatorul
    `;
    btnRestart.addEventListener('click', () => {
        resetQuiz();
    });

    resultCard.appendChild(scoreCircle);
    resultCard.appendChild(title);
    resultCard.appendChild(text);
    resultCard.appendChild(btnRestart);

    quizContainer.appendChild(resultCard);
}

// Render Keyboard hints helper
function renderKeyboardHints(isChecked, isMultiple) {
    const hints = document.createElement('div');
    hints.className = 'keyboard-hints';
    
    if (!isChecked) {
        hints.innerHTML = `
            <span>Selectează: <span class="key-badge">A</span> <span class="key-badge">B</span> <span class="key-badge">C</span> <span class="key-badge">D</span></span>
            ${isMultiple ? '<span>Verifică: <span class="key-badge">Space</span> / <span class="key-badge">Enter</span></span>' : ''}
        `;
    } else {
        hints.innerHTML = `
            <span>Continuă: <span class="key-badge">Space</span> / <span class="key-badge">Enter</span> / <span class="key-badge">→</span></span>
        `;
    }
    quizContainer.appendChild(hints);
}

// Option selection handler
function handleOptionSelect(qNum, letter, isMultiple) {
    if (checkedQuestions.has(qNum)) return;

    if (!userAnswers[qNum]) {
        userAnswers[qNum] = [];
    }

    if (isMultiple) {
        const index = userAnswers[qNum].indexOf(letter);
        if (index > -1) {
            userAnswers[qNum].splice(index, 1);
        } else {
            userAnswers[qNum].push(letter);
        }
    } else {
        userAnswers[qNum] = [letter];
    }

    saveProgress();
    
    // Dynamically update option UI classes without rendering everything
    const card = document.getElementById(`card-${qNum}`);
    if (card) {
        const optionItems = card.querySelectorAll('.option-item');
        optionItems.forEach(item => {
            const input = item.querySelector('input');
            const isSelected = userAnswers[qNum].includes(input.value);
            if (isSelected) {
                item.classList.add('selected');
                input.checked = true;
            } else {
                item.classList.remove('selected');
                input.checked = false;
            }
        });

        const btnVerify = card.querySelector('.btn-primary');
        if (btnVerify) {
            btnVerify.disabled = userAnswers[qNum].length === 0;
        }
    }
}

// Check and mark question as answered
function checkQuestion(qNum) {
    if (checkedQuestions.has(qNum)) return;
    
    const selections = userAnswers[qNum] || [];
    if (selections.length === 0) return;

    checkedQuestions.add(qNum);
    saveProgress();
    updateStats();
    renderCurrentState();
}

// Advance to next question
function goToNextQuestion() {
    if (currentIndex < questions.length) {
        currentIndex++;
        saveProgress();
        updateStats();
        renderCurrentState();
    }
}

// Shuffle implementation (Durstenfeld shuffle)
function shuffleQuestionsList() {
    // Reset selections and indices
    userAnswers = {};
    checkedQuestions.clear();
    currentIndex = 0;
    
    // Shuffle the array copy
    for (let i = questions.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [questions[i], questions[j]] = [questions[j], questions[i]];
    }
    
    saveProgress();
    saveShuffledOrder();
    updateStats();
    renderCurrentState();
}

// Reset Quiz
function resetQuiz() {
    userAnswers = {};
    checkedQuestions.clear();
    currentIndex = 0;
    questions = [...QUESTIONS]; // Reset order
    
    // Clear all storage related keys
    localStorage.removeItem('is3_quiz_index');
    localStorage.removeItem('is3_quiz_answers');
    localStorage.removeItem('is3_quiz_checked');
    localStorage.removeItem('is3_quiz_shuffled');
    
    updateStats();
    renderCurrentState();
}

// Save progress to local storage
function saveProgress() {
    localStorage.setItem('is3_quiz_index', currentIndex);
    localStorage.setItem('is3_quiz_answers', JSON.stringify(userAnswers));
    localStorage.setItem('is3_quiz_checked', JSON.stringify(Array.from(checkedQuestions)));
}

// Save shuffled questions order so it persists on page reload
function saveShuffledOrder() {
    const order = questions.map(q => q.number);
    localStorage.setItem('is3_quiz_shuffled', JSON.stringify(order));
}

// Load progress from local storage
function loadProgress() {
    try {
        const savedIndex = localStorage.getItem('is3_quiz_index');
        const savedAnswers = localStorage.getItem('is3_quiz_answers');
        const savedChecked = localStorage.getItem('is3_quiz_checked');
        const savedShuffled = localStorage.getItem('is3_quiz_shuffled');
        
        if (savedShuffled) {
            const order = JSON.parse(savedShuffled);
            // Re-order questions based on stored shuffled order
            questions = order.map(num => QUESTIONS.find(q => q.number === num)).filter(Boolean);
        } else {
            questions = [...QUESTIONS];
        }

        if (savedIndex) {
            currentIndex = parseInt(savedIndex, 10);
            // Clamp index
            if (currentIndex > questions.length) currentIndex = questions.length;
        }
        
        if (savedAnswers) {
            userAnswers = JSON.parse(savedAnswers);
        }
        
        if (savedChecked) {
            const checkedArray = JSON.parse(savedChecked);
            checkedQuestions = new Set(checkedArray);
        }
    } catch (e) {
        console.error('Eroare la incarcarea datelor: ', e);
    }
}

// Run application
window.addEventListener('DOMContentLoaded', init);
