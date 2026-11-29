const API_CATEGORIES = "https://www.themealdb.com/api/json/v1/1/categories.php";
const API_FILTER_CATEGORY = "https://www.themealdb.com/api/json/v1/1/filter.php?c=";
const API_SEARCH_NAME = "https://www.themealdb.com/api/json/v1/1/search.php?s=";
const API_LOOKUP_ID = "https://www.themealdb.com/api/json/v1/1/lookup.php?i=";

document.addEventListener("DOMContentLoaded", () => {
    loadCategories();
    setupSearch();
    setupModalClose();

    // טעינת ברירת מחדל של מנות לקטלוג (מנות בשריות Beef)
    fetchRecipes(API_FILTER_CATEGORY + "Beef");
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

// --- 3. משיכת הקטגוריות ובניית כפתורי הסינון ---
async function loadCategories() {
    const categoriesContainer = document.getElementById("dynamic-categories");

    try {
        const response = await fetch(API_CATEGORIES);
        const data = await response.json();

        if (data.categories) {
            categoriesContainer.innerHTML = "";

            data.categories.forEach((cat, index) => {
                const btn = document.createElement("button");
                btn.className = `filter-btn ${index === 0 ? 'active' : ''}`;
                btn.innerText = translateCategory(cat.strCategory);
                btn.setAttribute("data-category-name", cat.strCategory);

                btn.addEventListener("click", () => {
                    document.querySelectorAll(".filter-btn").forEach(b => b.classList.remove("active"));
                    btn.classList.add("active");
                    document.getElementById("search-input").value = "";
                    fetchRecipes(API_FILTER_CATEGORY + cat.strCategory);
                });

                categoriesContainer.appendChild(btn);
            });
        }
    } catch (error) {
        console.error("שגיאה בטעינת קטגוריות:", error);
        categoriesContainer.innerHTML = "<div style='color:red;'>שגיאה בחיבור ל-API קטגוריות</div>";
    }
}

// --- 4. משיכת המנות והזרקתן לגריד הקטלוג ---
async function fetchRecipes(url) {
    const catalogGrid = document.getElementById("catalog-grid");
    catalogGrid.innerHTML = "<div class='loading'>השף משיג את חומרי הגלם... רק רגע!</div>";

    try {
        const response = await fetch(url);
        const data = await response.json();

        catalogGrid.innerHTML = "";

        if (data.meals && data.meals.length > 0) {
            const mealsToDisplay = data.meals.slice(0, 24);

            mealsToDisplay.forEach(meal => {
                const card = document.createElement("div");
                card.className = "recipe-card";

                const liked = isFavorite(meal.idMeal);

                card.innerHTML = `
                    <div class="recipe-img-wrapper">
                        <img src="${meal.strMealThumb}" alt="${meal.strMeal}">
                        <span class="recipe-tag">${meal.strArea || 'בינלאומי'}</span>
                        <button class="favorite-btn ${liked ? 'liked' : ''}" data-id="${meal.idMeal}">
                            ${liked ? '❤️' : '🤍'}
                        </button>
                    </div>
                    <div class="recipe-info">
                        <h3>${meal.strMeal}</h3>
                        <span class="recipe-btn-view">צפה במתכון המלא... ←</span>
                    </div>
                `;

                // אירוע לחיצה על הלב לשמירה במועדפים
                const favoriteBtn = card.querySelector(".favorite-btn");
                favoriteBtn.addEventListener("click", (e) => {
                    e.stopPropagation();

                    toggleFavorite(meal.idMeal);
                    const nowLiked = isFavorite(meal.idMeal);

                    favoriteBtn.innerHTML = nowLiked ? "❤️" : "🤍";
                    favoriteBtn.classList.toggle("liked", nowLiked);
                });
                
                // לחיצה על הכרטיסייה שומרת בצפיות האחרונות ופותחת מודאל
                card.addEventListener("click", () => {
                    saveRecentRecipe(meal.idMeal); // שמירה ב-LocalStorage של ה-recent
                    fetchAndOpenModal(meal.idMeal);
                });

                catalogGrid.appendChild(card);
            });
        } else {
            catalogGrid.innerHTML = "<div class='no-results'>לא מצאנו כלום... תנסו לחפש באנגלית משהו כמו Chicken או Salmon!</div>";
        }
    } catch (error) {
        console.error("שגיאה בטעינת מתכונים:", error);
        catalogGrid.innerHTML = "<div class='no-results'>בעיה בתקשורת עם ה-API. נסו שוב.</div>";
    }
}

// --- 5. שליפה דינמית בזמן אמת של מתכון מלא לפי ID ---
async function fetchAndOpenModal(idMeal) {
    try {
        const response = await fetch(API_LOOKUP_ID + idMeal);
        const data = await response.json();
        const meal = data.meals[0];

        if (meal) {
            openRecipeModal(meal);
        }
    } catch (error) {
        alert("אופס! לא הצלחנו למשוך את הוראות ההכנה למנה הזו.");
    }
}

// --- 6. פתיחת המודאל והרכבת המידע ---
function openRecipeModal(meal) {
    const modal = document.getElementById("recipe-modal");
    const modalBody = document.getElementById("modal-body-content");

    let ingredientsHTML = "";
    for (let i = 1; i <= 20; i++) {
        const ingredient = meal[`strIngredient${i}`];
        const measure = meal[`strMeasure${i}`];

        if (ingredient && ingredient.trim() !== "") {
            ingredientsHTML += `<li dir="ltr">${measure ? measure.trim() : ""} - ${ingredient.trim()}</li>`;
        }
    }

    modalBody.innerHTML = `
        <img class="modal-header-img" src="${meal.strMealThumb}" alt="${meal.strMeal}">
        <h2 class="modal-title">${meal.strMeal}</h2>
        <div class="modal-meta">
            <span><strong>מטבח:</strong> ${meal.strArea || 'בינלאומי'}</span>
            <span><strong>קטגוריה:</strong> ${meal.strCategory || 'כללי'}</span>
        </div>
        
        <h3 class="modal-section-title">מה להכין על השיש? (רכיבים)</h3>
        <ul class="ingredients-list">
            ${ingredientsHTML}
        </ul>
        
        <h3 class="modal-section-title">הוראות הכנה (שלב אחרי שלב)</h3>
        <p class="instructions-text" dir="ltr">${meal.strInstructions}</p>
        
        ${meal.strYoutube ? `<a href="${meal.strYoutube}" target="_blank" class="modal-youtube-btn">🎬 מדריך וידאו ב-YouTube</a>` : ""}
    `;

    modal.style.display = "block";
    document.body.style.overflow = "hidden";
}

// --- 7. ניהול חיפוש טקסט חופשי ---
function setupSearch() {
    const searchInput = document.getElementById("search-input");
    const searchBtn = document.getElementById("search-btn");

    searchBtn.addEventListener("click", () => {
        const query = searchInput.value.trim();
        if (query) {
            document.querySelectorAll(".filter-btn").forEach(b => b.classList.remove("active"));
            fetchRecipes(API_SEARCH_NAME + query);
        }
    });

    searchInput.addEventListener("keypress", (e) => {
        if (e.key === "Enter") searchBtn.click();
    });
}

// --- 8. סגירת מודאל ---
function setupModalClose() {
    const modal = document.getElementById("recipe-modal");
    const closeBtn = document.querySelector(".close-modal");

    closeBtn.addEventListener("click", () => {
        modal.style.display = "none";
        document.body.style.overflow = "auto";
    });

    window.addEventListener("click", (e) => {
        if (e.target === modal) {
            modal.style.display = "none";
            document.body.style.overflow = "auto";
        }
    });
}

// --- 9. פונקציית עזר לתרגום כפתורים ---
function translateCategory(cat) {
    const dictionary = {
        "Beef": "בשר בקר 🥩",
        "Chicken": "עוף 🍗",
        "Dessert": "קינוחים 🍰",
        "Lamb": "כבש 🐑",
        "Miscellaneous": "שונות 🍕",
        "Pasta": "פסטה 🍝",
        "Pork": "חזיר 🥓",
        "Seafood": "פירות ים 🐟",
        "Side": "תוספות 🍟",
        "Starter": "מנות ראשונות 🥗",
        "Vegan": "טבעוני 🌱",
        "Vegetarian": "צמחוני 🥑",
        "Breakfast": "ארוחת בוקר 🍳",
        "Goat": "עיזים 🐐"
    };
    return dictionary[cat] || cat;
}