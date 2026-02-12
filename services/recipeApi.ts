import axios from "axios";

const API_KEY = "48d104c7c2994ddab5723c0c6f93520e";
const BASE_URL = "https://api.spoonacular.com/recipes";
const MEAL_PLAN_URL = "https://api.spoonacular.com/mealplanner";

/**
 * 1. Pantry Search (By Ingredients)
 */
export const fetchRecipesByPantry = async (ingredients: string[]) => {
  try {
    const ingredientString = ingredients.join(",");
    const response = await axios.get(`${BASE_URL}/findByIngredients`, {
      params: {
        ingredients: ingredientString,
        number: 10,
        ranking: 1,
        apiKey: API_KEY,
      },
    });
    return response.data;
  } catch (error) {
    console.error("API Error (Pantry):", error);
    return [];
  }
};

/**
 * 2. Complex Search (By Query, Cuisine, Diet, Allergies, etc.)
 */
export const fetchComplexRecipes = async (
  query: string = "",
  cuisine: string = "",
  diet: string = "",
  intolerances: string = "",
  maxReadyTime: number = 60
) => {
  try {
    const response = await axios.get(`${BASE_URL}/complexSearch`, {
      params: {
        query: query,
        cuisine: cuisine,
        diet: diet,
        intolerances: intolerances,
        maxReadyTime: maxReadyTime,
        addRecipeInformation: true,
        fillIngredients: true,
        number: 10,
        sort: "popularity",
        apiKey: API_KEY,
      },
    });
    return response.data.results;
  } catch (error) {
    console.error("API Error (Complex Search):", error);
    return [];
  }
};

/**
 * 3. Generate Meal Plan (AI-powered with strict filtering)
 */
export const generateMealPlan = async (
  timeFrame: "day" | "week" = "week",
  targetCalories?: number,
  diet?: string,
  exclude?: string
) => {
  try {
    const response = await axios.get(`${MEAL_PLAN_URL}/generate`, {
      params: {
        timeFrame: timeFrame,
        targetCalories: targetCalories,
        diet: diet,
        exclude: exclude,
        apiKey: API_KEY,
      },
    });
    return response.data;
  } catch (error) {
    console.error("API Error (Meal Plan Generation):", error);
    return null;
  }
};

/**
 * 4. Parse Natural Language to Meal Plan with ULTRA-SPECIFIC Filtering
 */
export const parseUserRequestToMealPlan = async (userRequest: string) => {
  try {
    // Extract parameters from natural language with enhanced detection
    const params = extractMealPlanParams(userRequest);

    console.log("Extracted params:", params);

    // Use custom meal plan generation for better filtering
    const mealPlan = await generateCustomMealPlanWithStrictFiltering(
      params.numberOfDays,
      params.mealsPerDay,
      params.diet,
      params.exclude,
      params.cuisine,
      params.maxReadyTime,
      params.mealTypes
    );

    if (!mealPlan) {
      return null;
    }

    return {
      ...mealPlan,
      userRequest: userRequest,
      generatedAt: new Date().toISOString(),
      params: params,
    };
  } catch (error) {
    console.error("API Error (Parse User Request):", error);
    return null;
  }
};

/**
 * 5. ENHANCED Extract Meal Plan Parameters - Ultra-Specific Detection
 */
function extractMealPlanParams(userRequest: string): {
  timeFrame: "day" | "week";
  numberOfDays: number;
  mealsPerDay: number;
  targetCalories?: number;
  diet?: string;
  exclude?: string;
  cuisine?: string;
  maxReadyTime?: number;
  mealTypes?: string[];
} {
  const lowerRequest = userRequest.toLowerCase();

  // ========== TIME FRAME & NUMBER OF DAYS ==========
  let timeFrame: "day" | "week" = "week";
  let numberOfDays = 7;

  // Check for specific day counts
  if (lowerRequest.match(/\b1\s*day\b/) || lowerRequest.includes("today")) {
    timeFrame = "day";
    numberOfDays = 1;
  } else if (lowerRequest.match(/\b2\s*days?\b/)) {
    numberOfDays = 2;
  } else if (lowerRequest.match(/\b3\s*days?\b/)) {
    numberOfDays = 3;
  } else if (lowerRequest.match(/\b4\s*days?\b/)) {
    numberOfDays = 4;
  } else if (lowerRequest.match(/\b5\s*days?\b/)) {
    numberOfDays = 5;
  } else if (lowerRequest.match(/\b6\s*days?\b/)) {
    numberOfDays = 6;
  } else if (
    lowerRequest.match(/\b7\s*days?\b/) ||
    lowerRequest.includes("week") ||
    lowerRequest.includes("weekly")
  ) {
    numberOfDays = 7;
    timeFrame = "week";
  }

  // ========== MEALS PER DAY ==========
  let mealsPerDay = 1; // Default
  const mealTypes: string[] = [];

  // Check for "all meals" or "3 meals"
  if (
    lowerRequest.includes("all meals") ||
    lowerRequest.includes("3 meals") ||
    lowerRequest.includes("three meals")
  ) {
    mealsPerDay = 3;
    mealTypes.push("breakfast", "lunch", "dinner");
  }
  // Check for explicit "breakfast, lunch, and dinner" or "breakfast lunch dinner"
  else if (
    (lowerRequest.includes("breakfast") &&
      lowerRequest.includes("lunch") &&
      lowerRequest.includes("dinner")) ||
    lowerRequest.includes("breakfast, lunch, and dinner") ||
    lowerRequest.includes("breakfast lunch and dinner")
  ) {
    mealsPerDay = 3;
    mealTypes.push("breakfast", "lunch", "dinner");
  }
  // Check for "lunch and dinner"
  else if (
    (lowerRequest.includes("lunch") && lowerRequest.includes("dinner")) ||
    lowerRequest.includes("lunch and dinner") ||
    lowerRequest.includes("lunch & dinner")
  ) {
    mealsPerDay = 2;
    mealTypes.push("lunch", "dinner");
  }
  // Check for "breakfast and lunch"
  else if (
    (lowerRequest.includes("breakfast") && lowerRequest.includes("lunch")) ||
    lowerRequest.includes("breakfast and lunch")
  ) {
    mealsPerDay = 2;
    mealTypes.push("breakfast", "lunch");
  }
  // Check for individual meal types only
  else if (
    lowerRequest.includes("dinner only") ||
    lowerRequest.includes("dinners only") ||
    lowerRequest.includes("just dinner") ||
    (lowerRequest.includes("dinner") &&
      !lowerRequest.includes("lunch") &&
      !lowerRequest.includes("breakfast"))
  ) {
    mealsPerDay = 1;
    mealTypes.push("dinner");
  } else if (
    lowerRequest.includes("lunch only") ||
    lowerRequest.includes("lunches only") ||
    lowerRequest.includes("just lunch") ||
    (lowerRequest.includes("lunch") &&
      !lowerRequest.includes("dinner") &&
      !lowerRequest.includes("breakfast"))
  ) {
    mealsPerDay = 1;
    mealTypes.push("lunch");
  } else if (
    lowerRequest.includes("breakfast only") ||
    lowerRequest.includes("breakfasts only") ||
    lowerRequest.includes("just breakfast") ||
    (lowerRequest.includes("breakfast") &&
      !lowerRequest.includes("lunch") &&
      !lowerRequest.includes("dinner"))
  ) {
    mealsPerDay = 1;
    mealTypes.push("breakfast");
  }
  // Default to dinner if no meals specified
  else {
    mealsPerDay = 1;
    mealTypes.push("dinner");
  }

  // ========== DIET TYPE - ULTRA SPECIFIC ==========
  let diet: string | undefined;
  const dietKeywords = {
    vegetarian: [
      "vegetarian",
      "veggie",
      "no meat",
      "plant based",
      "plant-based",
    ],
    vegan: ["vegan"],
    paleo: ["paleo", "paleolithic", "caveman diet"],
    ketogenic: ["keto", "ketogenic", "low carb", "low-carb"],
    "gluten free": ["gluten free", "gluten-free", "no gluten", "celiac"],
    pescatarian: ["pescatarian", "pescetarian", "fish only"],
    "lacto vegetarian": ["lacto vegetarian", "lacto-vegetarian"],
    "ovo vegetarian": ["ovo vegetarian", "ovo-vegetarian"],
    whole30: ["whole30", "whole 30"],
    primal: ["primal"],
  };

  for (const [dietType, keywords] of Object.entries(dietKeywords)) {
    if (keywords.some((keyword) => lowerRequest.includes(keyword))) {
      diet = dietType;
      break;
    }
  }

  // ========== CUISINE - COMPREHENSIVE GLOBAL COVERAGE ==========
  let cuisine: string | undefined;
  const cuisineKeywords = {
    chinese: ["chinese", "china"],
    japanese: ["japanese", "japan", "sushi", "ramen"],
    thai: ["thai", "thailand"],
    indian: ["indian", "india", "curry"],
    korean: ["korean", "korea"],
    vietnamese: ["vietnamese", "vietnam", "pho"],
    malaysian: ["malaysian", "malaysia"],
    indonesian: ["indonesian", "indonesia"],
    filipino: ["filipino", "philippines"],
    "middle eastern": [
      "middle eastern",
      "middle-eastern",
      "arab",
      "arabian",
      "lebanese",
      "turkish",
      "persian",
      "moroccan",
      "egyptian",
      "qatari",
      "emirati",
      "saudi",
    ],
    italian: ["italian", "italy", "pasta", "pizza"],
    french: ["french", "france"],
    spanish: ["spanish", "spain"],
    greek: ["greek", "greece", "mediterranean"],
    german: ["german", "germany"],
    british: ["british", "english", "uk"],
    irish: ["irish", "ireland"],
    american: ["american", "usa", "us food"],
    mexican: ["mexican", "mexico", "tex-mex"],
    cajun: ["cajun", "creole", "louisiana"],
    southern: ["southern", "soul food"],
    caribbean: ["caribbean", "jamaican", "cuban"],
    "latin american": ["latin american", "south american"],
    african: ["african", "ethiopian", "nigerian"],
    jewish: ["jewish", "kosher"],
    nordic: ["nordic", "scandinavian", "swedish", "norwegian"],
    "eastern european": ["eastern european", "russian", "polish"],
  };

  for (const [cuisineType, keywords] of Object.entries(cuisineKeywords)) {
    if (keywords.some((keyword) => lowerRequest.includes(keyword))) {
      cuisine = cuisineType;
      break;
    }
  }

  // ========== EXCLUSIONS/INTOLERANCES - COMPREHENSIVE ==========
  let exclude: string | undefined;
  const excludeKeywords = {
    dairy: ["no dairy", "without dairy", "dairy free", "dairy-free", "lactose"],
    egg: ["no egg", "without egg", "egg free", "egg-free"],
    gluten: ["no gluten", "without gluten", "gluten free", "gluten-free"],
    grain: ["no grain", "without grain", "grain free", "grain-free"],
    peanut: ["no peanut", "without peanut", "peanut free", "peanut-free"],
    seafood: ["no seafood", "without seafood", "seafood free", "no fish"],
    sesame: ["no sesame", "without sesame", "sesame free"],
    shellfish: ["no shellfish", "without shellfish", "shellfish free"],
    soy: ["no soy", "without soy", "soy free", "soy-free"],
    "tree nut": [
      "no nuts",
      "without nuts",
      "nut free",
      "nut-free",
      "no tree nut",
    ],
    wheat: ["no wheat", "without wheat", "wheat free", "wheat-free"],
    sulfite: ["no sulfite", "without sulfite"],
  };

  const foundExclusions: string[] = [];
  for (const [allergen, keywords] of Object.entries(excludeKeywords)) {
    if (keywords.some((keyword) => lowerRequest.includes(keyword))) {
      foundExclusions.push(allergen);
    }
  }

  if (foundExclusions.length > 0) {
    exclude = foundExclusions.join(",");
  }

  // ========== CALORIE TARGETS & PROTEIN ==========
  let targetCalories: number | undefined;

  // High protein takes precedence
  if (
    lowerRequest.includes("high protein") ||
    lowerRequest.includes("protein") ||
    lowerRequest.includes("muscle")
  ) {
    targetCalories = 2200; // High protein
  } else if (
    lowerRequest.includes("low calorie") ||
    lowerRequest.includes("low-calorie") ||
    lowerRequest.includes("low cal") ||
    lowerRequest.includes("weight loss") ||
    lowerRequest.includes("diet")
  ) {
    targetCalories = 1500;
  } else if (
    lowerRequest.includes("high calorie") ||
    lowerRequest.includes("high-calorie") ||
    lowerRequest.includes("bulking") ||
    lowerRequest.includes("muscle gain")
  ) {
    targetCalories = 2500;
  } else if (
    lowerRequest.includes("healthy") ||
    lowerRequest.includes("balanced")
  ) {
    targetCalories = 2000;
  }

  // ========== TIME CONSTRAINTS ==========
  let maxReadyTime: number | undefined;
  if (
    lowerRequest.includes("quick") ||
    lowerRequest.includes("fast") ||
    lowerRequest.match(/\b30\s*min/) ||
    lowerRequest.includes("under 30")
  ) {
    maxReadyTime = 30;
  } else if (
    lowerRequest.match(/\b45\s*min/) ||
    lowerRequest.includes("under 45")
  ) {
    maxReadyTime = 45;
  } else if (
    lowerRequest.match(/\b60\s*min/) ||
    lowerRequest.includes("1 hour")
  ) {
    maxReadyTime = 60;
  }

  console.log("Extracted params:", {
    numberOfDays,
    mealsPerDay,
    mealTypes,
    diet,
    targetCalories,
  });

  return {
    timeFrame,
    numberOfDays,
    mealsPerDay,
    targetCalories,
    diet,
    exclude,
    cuisine,
    maxReadyTime,
    mealTypes: mealTypes.length > 0 ? mealTypes : undefined,
  };
}

/**
 * 6. Generate Custom Meal Plan with STRICT FILTERING + Fallback
 */
async function generateCustomMealPlanWithStrictFiltering(
  numberOfDays: number = 7,
  mealsPerDay: number = 1,
  diet?: string,
  exclude?: string,
  cuisine?: string,
  maxReadyTime?: number,
  mealTypes?: string[]
) {
  try {
    const mealPlan: any = {
      week: {},
      generatedAt: new Date().toISOString(),
      numberOfDays,
      mealsPerDay,
    };

    const days = [
      "monday",
      "tuesday",
      "wednesday",
      "thursday",
      "friday",
      "saturday",
      "sunday",
    ];

    // Determine which meal types to include
    const includedMealTypes =
      mealTypes && mealTypes.length > 0 ? mealTypes : ["dinner"]; // Default to dinner

    for (let i = 0; i < numberOfDays; i++) {
      const dayName = days[i];
      const dayMeals = [];

      // Get meals for each type
      for (const mealType of includedMealTypes) {
        let recipes = await searchRecipesWithStrictFilters(
          mealType as "breakfast" | "lunch" | "dinner",
          diet,
          exclude,
          cuisine,
          maxReadyTime,
          10 // Get more options
        );

        // FALLBACK 1: If no recipes found, try without time constraint
        if (recipes.length === 0 && maxReadyTime) {
          console.log("Fallback 1: Removing time constraint");
          recipes = await searchRecipesWithStrictFilters(
            mealType as "breakfast" | "lunch" | "dinner",
            diet,
            exclude,
            cuisine,
            undefined, // Remove time constraint
            10
          );
        }

        // FALLBACK 2: If still no recipes, try without cuisine
        if (recipes.length === 0 && cuisine) {
          console.log("Fallback 2: Removing cuisine constraint");
          recipes = await searchRecipesWithStrictFilters(
            mealType as "breakfast" | "lunch" | "dinner",
            diet,
            exclude,
            undefined, // Remove cuisine
            maxReadyTime,
            10
          );
        }

        // FALLBACK 3: If still no recipes, just use diet filter
        if (recipes.length === 0) {
          console.log("Fallback 3: Using only diet filter");
          recipes = await searchRecipesWithStrictFilters(
            mealType as "breakfast" | "lunch" | "dinner",
            diet,
            undefined, // Remove exclusions
            undefined, // Remove cuisine
            undefined, // Remove time
            10
          );
        }

        if (recipes.length > 0) {
          // Pick a random recipe from the results for variety
          const selectedRecipe =
            recipes[Math.floor(Math.random() * recipes.length)];

          dayMeals.push({
            id: selectedRecipe.id,
            title: selectedRecipe.title,
            readyInMinutes: selectedRecipe.readyInMinutes,
            servings: selectedRecipe.servings,
            image: selectedRecipe.image,
            imageType: selectedRecipe.imageType,
            mealType: mealType,
          });
        }
      }

      mealPlan.week[dayName] = {
        meals: dayMeals,
      };
    }

    return mealPlan;
  } catch (error) {
    console.error("API Error (Custom Meal Plan with Strict Filtering):", error);
    return null;
  }
}

/**
 * 7. Search Recipes with ULTRA-STRICT Filters
 */
async function searchRecipesWithStrictFilters(
  mealType: "breakfast" | "lunch" | "dinner" | "snack",
  diet?: string,
  exclude?: string,
  cuisine?: string,
  maxReadyTime?: number,
  numberOfRecipes: number = 10
) {
  try {
    // Build strict search parameters
    const searchParams: any = {
      type: mealType,
      addRecipeInformation: true,
      fillIngredients: true,
      number: numberOfRecipes,
      sort: "popularity",
      apiKey: API_KEY,
      instructionsRequired: true,
    };

    // Apply diet filter
    if (diet) {
      searchParams.diet = diet;
    }

    // Apply intolerances/exclusions
    if (exclude) {
      searchParams.intolerances = exclude;
    }

    // Apply cuisine filter
    if (cuisine) {
      searchParams.cuisine = cuisine;
    }

    // Apply time constraint
    if (maxReadyTime) {
      searchParams.maxReadyTime = maxReadyTime;
    }

    console.log("Search params:", searchParams);

    const response = await axios.get(`${BASE_URL}/complexSearch`, {
      params: searchParams,
    });

    const recipes = response.data.results || [];

    console.log(
      `Found ${recipes.length} recipes for ${mealType} with filters:`,
      { diet, exclude, cuisine, maxReadyTime }
    );

    return recipes;
  } catch (error) {
    console.error("API Error (Strict Recipe Search):", error);
    return [];
  }
}

/**
 * 8. Fetch Recipe Details by ID
 */
export const fetchRecipeDetails = async (recipeId: number) => {
  try {
    const response = await axios.get(`${BASE_URL}/${recipeId}/information`, {
      params: {
        includeNutrition: true,
        apiKey: API_KEY,
      },
    });
    return response.data;
  } catch (error) {
    console.error(`API Error (Recipe Details for ID ${recipeId}):`, error);
    return null;
  }
};

/**
 * 9. Search Recipes for Specific Meal Type (Legacy - kept for compatibility)
 */
export const searchRecipesByMealType = async (
  mealType: "breakfast" | "lunch" | "dinner" | "snack",
  query: string = "",
  diet?: string,
  maxReadyTime: number = 60,
  numberOfRecipes: number = 7
) => {
  try {
    const response = await axios.get(`${BASE_URL}/complexSearch`, {
      params: {
        query: query,
        type: mealType,
        diet: diet,
        maxReadyTime: maxReadyTime,
        addRecipeInformation: true,
        fillIngredients: true,
        number: numberOfRecipes,
        sort: "popularity",
        apiKey: API_KEY,
      },
    });
    return response.data.results;
  } catch (error) {
    console.error("API Error (Meal Type Search):", error);
    return [];
  }
};

/**
 * 10. Generate Custom Meal Plan (Legacy - kept for compatibility)
 */
export const generateCustomMealPlan = async (
  numberOfDays: number = 7,
  mealsPerDay: number = 3,
  diet?: string,
  cuisine?: string
) => {
  try {
    const mealPlan: any = {
      week: {},
      generatedAt: new Date().toISOString(),
      numberOfDays,
      mealsPerDay,
    };

    const days = [
      "monday",
      "tuesday",
      "wednesday",
      "thursday",
      "friday",
      "saturday",
      "sunday",
    ];

    for (let i = 0; i < numberOfDays; i++) {
      const dayName = days[i];
      const dayMeals = [];

      if (mealsPerDay >= 1) {
        const breakfast = await searchRecipesByMealType(
          "breakfast",
          "",
          diet,
          30,
          1
        );
        if (breakfast.length > 0) {
          dayMeals.push({
            id: breakfast[0].id,
            title: breakfast[0].title,
            readyInMinutes: breakfast[0].readyInMinutes,
            servings: breakfast[0].servings,
            image: breakfast[0].image,
            imageType: breakfast[0].imageType,
            mealType: "breakfast",
          });
        }
      }

      if (mealsPerDay >= 2) {
        const lunch = await searchRecipesByMealType("lunch", "", diet, 45, 1);
        if (lunch.length > 0) {
          dayMeals.push({
            id: lunch[0].id,
            title: lunch[0].title,
            readyInMinutes: lunch[0].readyInMinutes,
            servings: lunch[0].servings,
            image: lunch[0].image,
            imageType: lunch[0].imageType,
            mealType: "lunch",
          });
        }
      }

      if (mealsPerDay >= 3) {
        const dinner = await searchRecipesByMealType(
          "dinner",
          cuisine || "",
          diet,
          60,
          1
        );
        if (dinner.length > 0) {
          dayMeals.push({
            id: dinner[0].id,
            title: dinner[0].title,
            readyInMinutes: dinner[0].readyInMinutes,
            servings: dinner[0].servings,
            image: dinner[0].image,
            imageType: dinner[0].imageType,
            mealType: "dinner",
          });
        }
      }

      mealPlan.week[dayName] = {
        meals: dayMeals,
      };
    }

    return mealPlan;
  } catch (error) {
    console.error("API Error (Custom Meal Plan):", error);
    return null;
  }
};
