const API_RANDOM = "https://www.themealdb.com/api/json/v1/1/random.php";
const API_LOOKUP_ID = "https://www.themealdb.com/api/json/v1/1/lookup.php?i=";

document.addEventListener("DOMContentLoaded", () => {
    initHomePage();
    renderRecentlyViewed(); // טעינת היסטוריית הצפיות בדף הבית
    setupModalClose();
});

// --- 1. ניהול מועדפים (Favorites) ---
function getFavorites() {
    return JSON.parse(localStorage.getItem("favoriteMeals")) || [];
}

function saveFavorites(favorites) {
    localStorage.setItem("favoriteMeals", JSON.stringify(favorites));
}

function isFavorite(idMeal) {
    return getFavorites().includes(idMeal);
}

function toggleFavorite(idMeal) {
    let favorites = getFavorites();
    if (favorites.includes(idMeal)) {
        favorites = favorites.filter(id => id !== idMeal);
    } else {
        favorites.push(idMeal);
    }
    saveFavorites(favorites);
}

// --- 2. ניהול היסטוריית צפיות אחרונות (Recently Viewed) ---
function getRecentRecipes() {
    return JSON.parse(localStorage.getItem("recentRecipes")) || [];
}

function saveRecentRecipe(idMeal) {
    let recents = getRecentRecipes();
    
    // הסרת ה-ID אם הוא כבר קיים כדי למנוע כפילויות ולהקפיץ אותו לראש הרשימה
    recents = recents.filter(id => id !== idMeal);
    
    // הוספה לראש המערך
    recents.unshift(idMeal);
    
    // הגבלה ל-3 פריטים בלבד
    if (recents.length > 3) {
        recents.pop();
    }
    
    localStorage.setItem("recentRecipes", JSON.stringify(recents));
}

// הצגת המתכונים האחרונים שנצפו בתחתית דף הבית
async function renderRecentlyViewed() {
    const recentGrid = document.getElementById("recent-recipes-grid");
    if (!recentGrid) return;

    const recents = getRecentRecipes();
    
    if (recents.length === 0) {
        recentGrid.innerHTML = "<div class='no-results'>עוד לא צפית באף מתכון... הגיע הזמן לבחור משהו!</div>";
        return;
    }

    recentGrid.innerHTML = "";

    // שליפת הנתונים מה-API עבור כל ID שנשמר בהיסטוריה
    for (let idMeal of recents) {
        try {
            const response = await fetch(API_LOOKUP_ID + idMeal);
            const data = await response.json();
            const meal = data.meals ? data.meals[0] : null;
            
            if (meal) {
                recentGrid.appendChild(createRecipeCard(meal));
            }
        } catch (error) {
            console.error("שגיאה בטעינת היסטוריית צפיות:", error);
        }
    }
}

// --- 3. טעינת מתכונים רנדומליים לדף הבית ---
async function initHomePage() {
    const featuredGrid = document.getElementById("featured-recipes-grid");
    if (!featuredGrid) return;

    featuredGrid.innerHTML = ""; 

    for (let i = 0; i < 3; i++) {
        try {
            const response = await fetch(API_RANDOM);
            const data = await response.json();
            const meal = data.meals[0];

            if (meal) {
                featuredGrid.appendChild(createRecipeCard(meal));
            }
        } catch (error) {
            console.error("שגיאה במשיכת נתונים:", error);
            featuredGrid.innerHTML = "<div class='no-results'>אופס, המטבח עמוס! נסה לרענן.</div>";
        }
    }
}

// --- 4. יצירת כרטיסיית מנה בודדת דינמית ---
function createRecipeCard(meal) {
    const card = document.createElement("div");
    card.className = "recipe-card";

    const liked = isFavorite(meal.idMeal);

    card.innerHTML = `
        <div class="recipe-img-wrapper">
            <img src="${meal.strMealThumb}" alt="${meal.strMeal}">
            <span class="recipe-tag">${meal.strCategory || 'מומלץ'}</span>
            <button class="favorite-btn ${liked ? 'liked' : ''}" data-id="${meal.idMeal}">
                ${liked ? '❤️' : '🤍'}
            </button>
        </div>
        <div class="recipe-info">
            <h3>${meal.strMeal}</h3>
            <span class="recipe-btn-view">בוא נראה מתכון... ←</span>
        </div>
    `;

    // אירוע ללחיצה על כפתור הלב (מועדפים) בלבד
    const favoriteBtn = card.querySelector(".favorite-btn");
    favoriteBtn.addEventListener("click", (e) => {
        e.stopPropagation(); // מונע פתיחה של המודאל בעת לחיצה על הלב

        toggleFavorite(meal.idMeal);
        const nowLiked = isFavorite(meal.idMeal);
        
        favoriteBtn.innerHTML = nowLiked ? "❤️" : "🤍";
        favoriteBtn.classList.toggle("liked", nowLiked);
    });

    // לחיצה על שאר הכרטיסייה פותחת את המודאל
    card.addEventListener("click", () => {
        // שמירה בהיסטוריית הצפיות ברגע שפתחו את המתכון
        saveRecentRecipe(meal.idMeal);
        openRecipeModal(meal);
    });

    return card;
}

// --- 5. הצגת מודאל מורחב ---
function openRecipeModal(meal) {
    const modal = document.getElementById("recipe-modal");
    const modalBody = document.getElementById("modal-body-content");

    let ingredientsHTML = "";
    for (let i = 1; i <= 20; i++) {
        const ingredient = meal[`strIngredient${i}`];
        const measure = meal[`strMeasure${i}`];

        if (ingredient && ingredient.trim() !== "") {
            ingredientsHTML += `<li dir="ltr">${measure ? measure.trim() : ""} ${ingredient.trim()}</li>`;
        }
    }

    modalBody.innerHTML = `
        <img class="modal-header-img" src="${meal.strMealThumb}" alt="${meal.strMeal}">
        <h2 class="modal-title">${meal.strMeal}</h2>
        <div class="modal-meta">
            <span><strong>קטגוריה:</strong> ${meal.strCategory || 'כללי'}</span>
            <span><strong>אזור/סגנון:</strong> ${meal.strArea || 'בינלאומי'}</span>
        </div>
        
        <h3 class="modal-section-title">מה צריך? (רכיבים)</h3>
        <ul class="ingredients-list">
            ${ingredientsHTML}
        </ul>
        
        <h3 class="modal-section-title">איך מכינים?</h3>
        <p class="instructions-text" dir="ltr">${meal.strInstructions}</p>
        
        ${meal.strYoutube ? `<a href="${meal.strYoutube}" target="_blank" class="modal-youtube-btn">🎬 צפו במדריך ב-YouTube</a>` : ""}
    `;

    modal.style.display = "block";
    document.body.style.overflow = "hidden";
}

// --- 6. סגירת המודאל ---
function setupModalClose() {
    const modal = document.getElementById("recipe-modal");
    const closeBtn = document.querySelector(".close-modal");

    if (!modal || !closeBtn) return;

    closeBtn.addEventListener("click", () => {
        modal.style.display = "none";
        document.body.style.overflow = "auto";
        // רענון רשימת הצפיות האחרונות בדף הבית מיד עם סגירת המודאל
        renderRecentlyViewed();
    });

    window.addEventListener("click", (e) => {
        if (e.target === modal) {
            modal.style.display = "none";
            document.body.style.overflow = "auto";
            renderRecentlyViewed();
        }
    });
}