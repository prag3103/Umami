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
  diet: string = "", // Added Diet support
  intolerances: string = "", // Added Allergy support
  maxReadyTime: number = 60,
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
 * 3. Generate Meal Plan (AI-powered)
 * This function uses Spoonacular's meal plan generation
 */
export const generateMealPlan = async (
  timeFrame: "day" | "week" = "week",
  targetCalories?: number,
  diet?: string,
  exclude?: string,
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
 * 4. Parse Natural Language to Meal Plan
 * This function interprets user's natural language input and generates a meal plan
 */
export const parseUserRequestToMealPlan = async (userRequest: string) => {
  try {
    // Extract parameters from natural language
    const params = extractMealPlanParams(userRequest);

    // Generate meal plan based on extracted parameters
    const mealPlan = await generateMealPlan(
      params.timeFrame,
      params.targetCalories,
      params.diet,
      params.exclude,
    );

    if (!mealPlan) {
      return null;
    }

    // Fetch detailed recipe information for each meal
    const enrichedMealPlan = await enrichMealPlanWithRecipes(mealPlan);

    return {
      ...enrichedMealPlan,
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
 * 5. Extract Meal Plan Parameters from Natural Language
 * Helper function to parse user intent
 */
function extractMealPlanParams(userRequest: string): {
  timeFrame: "day" | "week";
  targetCalories?: number;
  diet?: string;
  exclude?: string;
} {
  const lowerRequest = userRequest.toLowerCase();

  // Determine time frame
  let timeFrame: "day" | "week" = "week";
  if (
    lowerRequest.includes("day") ||
    lowerRequest.includes("today") ||
    lowerRequest.includes("tomorrow")
  ) {
    timeFrame = "day";
  } else if (
    lowerRequest.includes("week") ||
    lowerRequest.includes("7 days") ||
    lowerRequest.includes("5 days")
  ) {
    timeFrame = "week";
  }

  // Extract diet type
  let diet: string | undefined;
  const dietKeywords = {
    vegetarian: ["vegetarian", "veggie"],
    vegan: ["vegan"],
    paleo: ["paleo"],
    ketogenic: ["keto", "ketogenic", "low carb"],
    "gluten free": ["gluten free", "gluten-free", "no gluten"],
    pescatarian: ["pescatarian", "fish only"],
  };

  for (const [dietType, keywords] of Object.entries(dietKeywords)) {
    if (keywords.some((keyword) => lowerRequest.includes(keyword))) {
      diet = dietType;
      break;
    }
  }

  // Extract calorie targets
  let targetCalories: number | undefined;
  if (lowerRequest.includes("low calorie") || lowerRequest.includes("diet")) {
    targetCalories = 1500;
  } else if (
    lowerRequest.includes("high calorie") ||
    lowerRequest.includes("bulking")
  ) {
    targetCalories = 2500;
  } else if (lowerRequest.includes("healthy")) {
    targetCalories = 2000;
  }

  // Extract exclusions
  let exclude: string | undefined;
  const excludeKeywords = ["dairy", "nuts", "shellfish", "eggs", "soy"];
  const foundExclusions = excludeKeywords.filter((keyword) =>
    lowerRequest.includes(keyword),
  );
  if (foundExclusions.length > 0) {
    exclude = foundExclusions.join(",");
  }

  return {
    timeFrame,
    targetCalories,
    diet,
    exclude,
  };
}

/**
 * 6. Enrich Meal Plan with Full Recipe Details
 * Fetches complete recipe information for each meal in the plan
 */
async function enrichMealPlanWithRecipes(mealPlan: any) {
  try {
    const meals = mealPlan.week || { monday: mealPlan };

    const enrichedWeek: any = {};

    for (const [day, dayMeals] of Object.entries(meals)) {
      const enrichedDay: any = {
        meals: [],
        nutrients: (dayMeals as any).nutrients,
      };

      for (const meal of (dayMeals as any).meals || []) {
        try {
          const recipeDetails = await fetchRecipeDetails(meal.id);
          enrichedDay.meals.push({
            ...meal,
            details: recipeDetails,
          });
        } catch (error) {
          console.error(`Error fetching recipe ${meal.id}:`, error);
          enrichedDay.meals.push(meal);
        }
      }

      enrichedWeek[day] = enrichedDay;
    }

    return {
      ...mealPlan,
      week: enrichedWeek,
    };
  } catch (error) {
    console.error("Error enriching meal plan:", error);
    return mealPlan;
  }
}

/**
 * 7. Fetch Recipe Details by ID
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
 * 8. Search Recipes for Specific Meal Type
 * Helper function to get recipes for breakfast, lunch, or dinner
 */
export const searchRecipesByMealType = async (
  mealType: "breakfast" | "lunch" | "dinner" | "snack",
  query: string = "",
  diet?: string,
  maxReadyTime: number = 60,
  numberOfRecipes: number = 7,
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
 * 9. Generate Custom Meal Plan from Search Results
 * Alternative approach if API limits are reached
 */
export const generateCustomMealPlan = async (
  numberOfDays: number = 7,
  mealsPerDay: number = 3,
  diet?: string,
  cuisine?: string,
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

      // Get breakfast
      if (mealsPerDay >= 1) {
        const breakfast = await searchRecipesByMealType(
          "breakfast",
          "",
          diet,
          30,
          1,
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

      // Get lunch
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

      // Get dinner
      if (mealsPerDay >= 3) {
        const dinner = await searchRecipesByMealType(
          "dinner",
          cuisine || "",
          diet,
          60,
          1,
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
