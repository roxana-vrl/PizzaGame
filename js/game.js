// Pizza recipes from easy to hard
var recipes = [['tomato_sauce','cheese'], ['tomato_sauce','cheese','pepperoni'], ['tomato_sauce','cheese','mushrooms','peppers'], ['tomato_sauce','cheese','onion','olives','tomato','basil']];
// Available ingredients
var ingredients = ['tomato_sauce','cheese','pepperoni','mushrooms','peppers','onion','olives','tomato','basil','pineapple'];
var names = ['Cheese Pizza','Pepperoni Pizza','Vegetable Pizza','Garden Pizza']; 
var steps = ['wet','soap','wash','rinse','dry']; // Correct order for washing hands
var instructions = ['Wet your hands first!','Now add some soap!','Tap Wash to wash your hands for 5 seconds!','Rinse off the soap!','Dry your hands!']; 
var player, avatar, lives, coins, level, step, remaining, timer, washTimer, added, active, clean; // Game variables
var hurryTimer;
var gameStartedAt, gameElapsed; // Total game time in milliseconds, separate from level countdowns 
// Sounds for feedback
var wrongSounds = ['oh_no','oops','no_worries','check_pizza','almost','keep_trying'];
var correctSounds = ['yummy','well_done','nice_work','delicious','amazing','perfect'];
var pizzaSounds = ['yay','pizza_ready','customer_happy'];
var usedCorrectSounds = [], usedPizzaSounds = []; // Keep each sound list separate 
var usedWrongSounds = []; // Keep track of sounds already played
var lastVoice = ''; // Last sound played
var muted = false; 
function el(id) { return document.getElementById(id); } 
function show(id, visible) { el(id).hidden = !visible; } 
function screen(id) { // Show one screen at a time
    var screens = ['menu','wash','pizzaGame','results']; 
    for (var i=0; i<screens.length; i++) { show(screens[i], screens[i] === id); } 
    show('exitConfirm',false); 
    document.body.classList.toggle('menuScreen', id === 'menu'); 
    document.body.classList.toggle('playing', id === 'wash' || id === 'pizzaGame'); 
    show('hud', id === 'wash' || id === 'pizzaGame'); 
}
function sound(file) { // Play a voice message
    if (muted) { return; } 
    el('voice').pause(); 
    lastVoice = file; 
    el('voice').src = 'sounds/voices/' + file + '.mp3'; 
    el('voice').play().catch(function() {}); // Continue if the sound cannot play
}
el('voice').onended = function() { // Restart music after the washing reminder
    if (!muted && !el('wash').hidden && lastVoice === 'wash_hands_karma') { 
        el('music').play().catch(function() {}); 
    }
};
function randomSound(files) { // Choose a sound without repeating it straight away
    if (muted) { return; }
    // Keep track of the sounds used in each group
    var used = files === correctSounds ? usedCorrectSounds :
        files === pizzaSounds ? usedPizzaSounds : usedWrongSounds;
    if (used.length >= files.length) { used.length = 0; }
    var choices = [];
    for (var i=0; i<files.length; i++) {
        if (used.indexOf(files[i]) === -1 && files[i] !== lastVoice) { choices.push(files[i]); }
    }
    if (choices.length === 0) {
        for (var j=0; j<files.length; j++) {
            if (used.indexOf(files[j]) === -1) { choices.push(files[j]); }
        }
    }
    var file = choices[Math.floor(Math.random()*choices.length)];
    used.push(file);
    sound(file);
}
el('sound').onclick = function() { // Turn sound on or off
    muted = !muted; 
    el('sound').textContent = muted ? 'Sound: Off' : 'Sound: On'; 
    if (muted) { el('voice').pause(); el('music').pause(); } 
    else if (active) { el('music').play().catch(function() {}); } 
};
function update() { // Update lives, coins and time
    el('hearts').textContent = '❤️'.repeat(lives) + '🤍'.repeat(3-lives); 
    el('hearts').setAttribute('aria-label', lives + ' lives'); // Text description of lives for screen readers
    el('coins').textContent = coins; 
    el('time').textContent = remaining; 
}
function stop() { // Stop timers and game actions
    clearInterval(timer); 
    clearInterval(washTimer); 
    el('handArea').classList.remove('washbing'); // Stop the hand animation
    clearTimeout(hurryTimer); 
    el('voice').pause(); 
    active = false; 
}
function countdown(seconds) { // Start the level timer
    clearInterval(timer); // Stop the old timer first
    remaining = seconds; 
    update(); 
    timer = setInterval(function() { // Update every second
        remaining--; 
        update(); 
        if (remaining <= 0) { finish(false); } // Finish when time runs out
    },1000);
}
function wrong(id, message) { // Handle a wrong answer

    // Only lose lives during the pizza levels
    if (id === 'pizzaFeedback') {
        lives--;
    }

    update();
    el(id).textContent = message;
    // Show red feedback for a wrong ingredient
    if (id === 'pizzaFeedback') {
        el(id).classList.remove('correctFeedback');
        el(id).classList.add('wrongFeedback');
    }
    

    if (id === 'pizzaFeedback' && lives > 0) {
        randomSound(wrongSounds);
    }

    if (lives <= 0) {
        finish(false);
    }
}
el('startForm').onsubmit = function(event) { // Check the name before starting
    event.preventDefault(); // Stop the page from reloading
    player = el('playerName').value.trim(); 
    if (!player) { el('nameError').textContent = 'Please enter your chef name.'; return; } 
    el('nameError').textContent = ''; 
    avatar = document.querySelector('input[name="avatar"]:checked').value; 
    startGame(); 
};
function startGame() { // Reset the game for a new player
    stop(); 
    coins = 0; level = 0; step = 0; lives = 3; clean = false; active = true;
    // Lock the food at the start of the game
document.querySelector('[data-step="food"]').lastChild.textContent = '🔒 Food';
    gameStartedAt = performance.now(); gameElapsed = null; // Start a fresh stopwatch for each game 
    el('chef').src = 'images/' + avatar + '.png'; 
    el('chefName').textContent = player; 
    updateWashGuide(); 
    el('washFeedback').textContent = ''; 
    show('dirt',true); show('bubbles',false); show('washTime',false); show('openKitchen',false); // Reset the washing area
    el('hands').style.transform = ''; 
    el('dirt').style.opacity = 1; 
    el('washSeconds').textContent = 5; 
    screen('wash'); 
    countdown(90); // Give 90 seconds for washing
    el('music').volume = 0.03; 
    el('music').pause(); // Pause music during the reminder
    sound('wash_hands_karma'); 
}
document.body.classList.add('menuScreen'); 
var washButtons = el('washActions').getElementsByTagName('button'); 
for (var i=0; i<washButtons.length; i++) { // Add a click event to each washing button
    washButtons[i].onclick = function() { washAction(this.getAttribute('data-step')); }; 
}
function updateWashGuide() { // Highlight the next washing step
    for (var i=0; i<washButtons.length; i++) { 
        washButtons[i].classList.remove('washHighlight'); 
        var finished = steps.indexOf(washButtons[i].getAttribute('data-step')); 
        var completed = finished !== -1 && finished < step; 
        washButtons[i].classList.toggle('washDone', completed); // Mark completed steps
        washButtons[i].disabled = completed; // Disable completed buttons
    }
    el('handArea').classList.remove('washHighlight'); 
    if (step >= steps.length) { 
        el('washProgress').textContent = '5 of 5 steps complete!'; 
        return; 
    }
    el('washProgress').textContent = 'Step ' + (step+1) + ' of 5'; 
    el('washStep').textContent = instructions[step]; 
    for (var j=0; j<washButtons.length; j++) { 
        if (washButtons[j].getAttribute('data-step') === steps[step]) { washButtons[j].classList.add('washHighlight'); } 
    }
}
function washAction(action) { // Check the washing order

    // Open the kitchen when the unlocked food button is clicked
    if (action === 'food' && clean && !el('wash').hidden) {
        loadPizza();
        return;
    }

    if (!active || clean) { return; }
    if (steps.indexOf(action) !== -1 && steps.indexOf(action) < step) { return; } // Ignore steps already completed
    if (action === 'food') {
    el('washFeedback').textContent = 'Wash your hands before touching food!';
    return;
}// Food is locked until hands are clean
    if (action === 'wash' && step === 2 && el('washTime').hidden === false) { return; } // Do not restart the wash timer
    if (action !== steps[step]) { wrong('washFeedback',instructions[step]); return; } 
    if (action === 'wash') { // Start the 5 second wash
        var seconds = 5; 
        show('washTime',true); 
        el('handArea').classList.add('washbing'); // Move the hands while washing
        el('washFeedback').textContent = 'Keep rubbing your palms, fingers and backs of your hands!'; 
        washTimer = setInterval(function() { 
            seconds--; 
            el('washSeconds').textContent = seconds; 
            el('dirt').style.opacity = seconds / 5; // Fade the dirt as the timer counts down
            if (seconds === 2) { el('washFeedback').textContent = 'Almost there!'; } 
            if (seconds === 0) { clearInterval(washTimer); el('handArea').classList.remove('washbing'); show('dirt',false); step++; updateWashGuide(); el('washFeedback').textContent = 'Great rubbing! Now rinse.'; } // Finish washing and move to rinsing
        },1000);
        return; 
    }
    if (action === 'soap') { show('bubbles',true); } 
    if (action === 'rinse') { show('dirt',false); show('bubbles',false); } 
    step++; 
    updateWashGuide(); 
    if (step === steps.length) { // Check if all washing steps are done
        clean = true; stop(); // Unlock the kitchen
        // Remove the food lock
document.querySelector('[data-step="food"]').lastChild.textContent = 'Food';
        if (!muted) { el('music').play().catch(function() {}); } 
        el('washStep').textContent = 'Great job! Your hands are clean!'; 
        el('washFeedback').textContent = 'You can now touch food safely.'; 
        show('openKitchen',true); 
    } else { el('washFeedback').textContent = 'Well done!'; } 
}
el('openKitchen').onclick = function() { if (clean) { loadPizza(); } }; // Open the kitchen only when hands are clean
function label(item) { return item.replace('_',' '); } // Replace underscores with spaces
function topping(target,item,index) { // Place ingredients on the pizza
    var positions; // Each position has left, top and width values
    var layer = 3; // Keep toppings above sauce and cheese
    switch (item) { // Choose positions for each ingredient
        case 'tomato_sauce': positions = [[50,50,77]]; layer = 1; break; // Sauce goes under the other ingredients
        case 'cheese': positions = [[50,25,25],[30,39,25],[69,39,25],[50,49,27],[30,62,25],[69,62,25],[50,74,24]]; layer = 2; break; // Cheese goes above the sauce
        case 'pepperoni': positions = [[34,30,20],[65,33,20],[50,52,20],[29,63,20],[65,69,20]]; break; 
        case 'mushrooms': positions = [[32,32,19],[68,36,19],[47,58,19],[62,73,17]]; break; 
        case 'peppers': positions = [[52,25,17],[28,52,17],[73,56,17],[39,72,17]]; break; 
        case 'onion': positions = [[32,30,16],[68,36,16],[48,66,16]]; break; 
        case 'olives': positions = [[50,25,13],[27,51,13],[73,53,13],[59,73,13]]; break; 
        case 'tomato': positions = [[46,43,18],[66,61,18],[32,69,17]]; break; 
        case 'basil': positions = [[35,45,13],[62,26,13],[51,54,13],[45,76,13]]; break; 
        default: positions = [[35,35,18],[65,60,18]]; break; 
    }
    for (var i=0; i<positions.length; i++) { // Add each piece of the ingredient
        var img = document.createElement('img'); 
        img.src = 'images/' + item + '.png'; 
        img.alt = i === 0 ? label(item) : ''; // Only describe each ingredient once
        img.className = 'topping'; 
        img.style.left = positions[i][0] + '%'; 
        img.style.top = positions[i][1] + '%'; 
        img.style.width = positions[i][2] + '%'; 
        img.style.zIndex = layer === 3 ? layer + index : layer; // Keep the toppings in the same layer order
        el(target).appendChild(img); 
    }
}
function loadPizza() { // Load the next pizza order
    stop(); 
    lives = 3; added = []; active = true; // Reset lives and ingredients for this order
    screen('pizzaGame'); 
    el('orderTitle').textContent = 'Level ' + (level+2) + ' - ' + names[level]; 
    var old = document.querySelectorAll('.topping'); 
    for (var i=0; i<old.length; i++) { old[i].remove(); } // Remove toppings from the previous order
    for (var j=0; j<recipes[level].length; j++) { topping('customerPizza',recipes[level][j],j); } // Build the customer pizza
    el('recipe').textContent = 'Recipe: ' + recipes[level].join(', ').replace(/_/g,' '); // Show the recipe in text
    el('ingredients').innerHTML = ''; 
    for (var k=0; k<ingredients.length; k++) { // Create a button for each ingredient
        var button = document.createElement('button'); 
        button.type = 'button'; button.setAttribute('data-item',ingredients[k]); 
        var img = document.createElement('img'); img.src = 'images/'+ingredients[k]+'.png'; img.alt = ''; img.draggable = false; 
        button.appendChild(img); button.appendChild(document.createTextNode(label(ingredients[k]))); 
        button.onpointerdown = dragStart; // Start dragging with mouse or touch
        el('ingredients').appendChild(button); 
    }
    el('pizzaFeedback').textContent = 'Your customer is waiting!';
    // Reset the feedback colour for the next pizza
    el('pizzaFeedback').classList.remove('correctFeedback', 'wrongFeedback'); 
    show('payment',false); show('nextPizza',false); 
    countdown(75-level*5); // Reduce the time for each new order
    // Play a reminder if the player needs more time
    hurryTimer = setTimeout(function() { // Wait 15 seconds
        if (active) { sound('hurry'); } 
    },15000);
}
var dragItem, ghost, startX, startY; // Variables for dragging
function dragStart(event) { // Start dragging an ingredient
    if (!active || this.disabled || event.button !== 0 || ghost) { return; } 
    event.preventDefault(); 
    dragItem = this.getAttribute('data-item'); 
    startX = event.clientX; startY = event.clientY; 
    ghost = this.querySelector('img').cloneNode(); // Copy the ingredient image for dragging
    ghost.className = 'dragGhost'; document.body.appendChild(ghost); 
    this.setPointerCapture(event.pointerId); // Keep tracking the pointer outside the button
    this.onpointermove = dragMove;
this.onpointerup = dragEnd;
this.onpointercancel = dragCancel;

// Clear the image if pointer capture is lost
this.onlostpointercapture = dragCancel;
    dragMove(event); 
}
function dragMove(event) { if (ghost) { ghost.style.left = (event.clientX-42)+'px'; ghost.style.top = (event.clientY-42)+'px'; } } // Move the image with the pointer
function dragCancel() { if (ghost) { ghost.remove(); ghost = null; } } // Remove the drag image
// Clear the drag image when leaving the window
window.addEventListener('blur', dragCancel);

// Clear the drag image when releasing the pointer
window.addEventListener('pointerup', dragCancel);
function dragEnd(event) { // Check where the ingredient was dropped
    if (!ghost) { return; } 
    var area = el('playerPizza').getBoundingClientRect(); 
    var moved = Math.abs(event.clientX-startX)>=10 || Math.abs(event.clientY-startY)>=10; // Check if the ingredient was moved
    var x = (event.clientX - area.left - area.width/2) / (area.width/2); // Calculate the horizontal drop position
    var y = (event.clientY - area.top - area.height/2) / (area.height/2); // Calculate the vertical drop position
    var drop = x*x + y*y <= 1; // Check if the drop is inside the round pizza
    dragCancel(); 
    if (moved && drop) { addIngredient(dragItem); } 
}
function addIngredient(item) { // Check the selected ingredient
    if (!active || !clean) { return; } 
    if (added.indexOf(item) !== -1) { el('pizzaFeedback').textContent = 'You already added that ingredient!'; return; } // Do not add the same ingredient twice
    var index = recipes[level].indexOf(item); 
    if (index === -1) { wrong('pizzaFeedback','Almost! Check the customer’s pizza.'); return; } // Wrong ingredient costs a life
    added.push(item); // Record the correct ingredient for this pizza
    // Mark the ingredient as used and prevent it from being dragged again
    var usedButton = el('ingredients').querySelector('[data-item="' + item + '"]');
    if (usedButton) {
        usedButton.disabled = true; // Disable mouse and touch interaction
        usedButton.classList.add('used'); // Display a green tick using CSS
        usedButton.setAttribute('aria-label', label(item) + ' - already added');
    }
    topping('playerPizza',item,index); 
    el('pizzaFeedback').textContent = 'Great job, little chef!'; // Show positive feedback
    // Show green feedback for a correct ingredient
    el('pizzaFeedback').classList.remove('wrongFeedback');
    el('pizzaFeedback').classList.add('correctFeedback');
    if (added.length !== recipes[level].length) { randomSound(correctSounds); } // Play a sound if more ingredients are needed
    if (added.length === recipes[level].length) { // Check if the pizza is complete
        if (level === recipes.length-1) { gameElapsed = Math.round(performance.now()-gameStartedAt); } // Stop the stopwatch at the final correct ingredient
        stop(); // Stop actions to avoid paying twice
        var payment = 50 + lives*10; // Calculate payment using the lives left
        coins += payment; update(); 
        el('payment').textContent = '🪙 Customer pays ' + payment + ' coins! Your customer loves the pizza!'; 
        show('payment',true); show('nextPizza',true); 
        randomSound(pizzaSounds); // Play a completed pizza sound
        el('nextPizza').textContent = level === recipes.length-1 ? 'See Results' : 'Next Pizza'; 
    }
}
el('nextPizza').onclick = function() { // Go to the next order
    if (active || el('nextPizza').hidden) { return; } 
    show('nextPizza',false); level++; 
    if (level === recipes.length) { finish(true); } else { loadPizza(); } // Show results after the last pizza
};
function formatTime(ms) { // Convert milliseconds into minutes, seconds and milliseconds
    if (!Number.isFinite(ms) || ms < 0) { return 'Not recorded'; }
    var minutes = Math.floor(ms / 60000);
    var seconds = Math.floor(ms / 1000) % 60;
    return String(minutes).padStart(2,'0') + ':' + String(seconds).padStart(2,'0') + '.' + String(ms % 1000).padStart(3,'0');
}
function compareScores(a,b) { // Higher score wins; for equal scores, shorter time wins
    if (a.score !== b.score) { return b.score-a.score; }
    // Old scores have no recorded time, so place them after timed scores with equal coins
    var timeA = Number.isFinite(a.time) && a.time >= 0 ? a.time : Infinity;
    var timeB = Number.isFinite(b.time) && b.time >= 0 ? b.time : Infinity;
    if (timeA === timeB) { return 0; } // Keep existing order for an exact tie
    return timeA < timeB ? -1 : 1;
}
function board(save) { // Load, rank and display the top three completed games
    var scores = [];
    var highest = false;
    var medalSound = 'completion_effect'; // Sound for a completed game outside the top three
    el('storageMessage').textContent = '';
    try {
        scores = JSON.parse(localStorage.getItem('pizzaRushScores') || '[]');
        if (!Array.isArray(scores)) { scores = []; }
        if (save) {
            var entry = {name:player,score:coins,time:gameElapsed}; // Store score and total time together
            highest = scores.every(function(old) { return compareScores(entry,old) < 0; });
            scores.push(entry);
        }
        scores.sort(compareScores); // Apply both ranking criteria before selecting the top three
        if (save) {
            // Find the medal for this exact game, even if two players have the same name
            var rank = scores.indexOf(entry);
            var medalSounds = ['gold_effect','silver_effect','bronze_effect'];
            if (rank >= 0 && rank < medalSounds.length) { medalSound = medalSounds[rank]; }
        }
        scores = scores.slice(0,3);
        if (save) { localStorage.setItem('pizzaRushScores',JSON.stringify(scores)); }
    } catch (error) { highest = false; medalSound = 'completion_effect'; el('storageMessage').textContent = 'Scores could not be saved on this device.'; }
    el('leaderboard').innerHTML = '';
    var medals = ['🥇','🥈','🥉'];
    for (var i=0; i<scores.length; i++) {
        var li = document.createElement('li');
        li.textContent = medals[i]+' '+scores[i].name+' - '+scores[i].score+' coins | Time: '+formatTime(scores[i].time);
        el('leaderboard').appendChild(li);
    }
    if (!scores.length) { el('storageMessage').textContent += ' No completed scores yet.'; }
    if (save) { sound(medalSound); } // Play the sound for the medal earned
    return highest;
}
function finish(won) { // End the game and show results
    stop(); dragCancel(); el('music').pause(); 
    screen('results'); 
    el('resultTitle').textContent = won ? 'Congratulations, little chef!' : 'Good try, little chef!'; 
    el('resultAvatar').src = 'images/'+avatar+'.png'; 
    el('resultName').textContent = player; 
    el('resultScore').textContent = 'Total coins: '+coins + (won ? ' | Time: '+formatTime(gameElapsed) : ''); 
    el('medal').textContent = won ? '🏅 Pizza Rush completion medal' : 'Try again to earn your medal!'; // Give a medal only if all orders are finished
    show('resultAvatar',true); show('playAgain',true); 
    board(won); // Save completed games and play the medal sound
    if (!won) { sound('game_over'); } // Encourage the player to try again
}
el('playAgain').onclick = startGame; 
function returnToMenu() { // Reset the game and return to the menu
    stop(); 
    el('music').pause(); 
    dragCancel(); 
    coins = 0; lives = 3; level = 0; step = 0; remaining = 0; // Reset game values
    clean = false; added = []; lastVoice = ''; usedWrongSounds = []; usedCorrectSounds = []; usedPizzaSounds = [];  
    var old = document.querySelectorAll('.topping'); 
    for (var i=0; i<old.length; i++) { old[i].remove(); } // Remove all toppings
    show('payment',false); show('nextPizza',false); 
    show('openKitchen',false); show('washTime',false); show('bubbles',false); 
    show('dirt',true); el('dirt').style.opacity = 1; 
    el('washSeconds').textContent = 5; 
    updateWashGuide(); 
    update(); 
    screen('menu'); // Return without saving an unfinished game
}
el('mainMenu').onclick = returnToMenu; 
// Ask the player before leaving the game
el('exitGame').onclick = function() {
    show('exitConfirm',true);
    sound('exit_confirm');
};

// Continue playing
el('exitNo').onclick = function() {
    show('exitConfirm',false);
    sound('keep_cooking');
};

// Return to the main menu
el('exitYes').onclick = function() {
    returnToMenu();
    sound('goodbye');
};
el('showBoard').onclick = function() { // Show the leaderboard from the menu
    screen('results'); el('resultTitle').textContent = 'Leaderboard'; 
    show('resultAvatar',false); show('playAgain',false); 
    el('resultName').textContent = ''; el('resultScore').textContent = ''; el('medal').textContent = ''; 
    board(false); // Load scores without saving a new one
};
