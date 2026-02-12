import axios from "axios";

const GOOGLE_VISION_API_KEY = "YOUR_GOOGLE_CLOUD_VISION_API_KEY";
const CLARIFAI_API_KEY = "7c6eae1c14104057af911307a0a4ce45";
const OPENAI_API_KEY = "YOUR_OPENAI_API_KEY";

async function convertImageToBase64(imageUri: string): Promise<string> {
  try {
    const response = await fetch(imageUri);
    const blob = await response.blob();
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64data = reader.result as string;
        const base64 = base64data.split(",")[1];
        resolve(base64);
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } catch (error) {
    console.error("Error converting image to base64:", error);
    throw error;
  }
}

export async function detectIngredientsWithGoogleVision(
  imageUri: string
): Promise<string[]> {
  return [];
}

export async function detectIngredientsWithClarifai(
  imageUri: string
): Promise<string[]> {
  try {
    const base64Image = await convertImageToBase64(imageUri);
    const response = await axios.post(
      "https://api.clarifai.com/v2/models/food-item-recognition/outputs",
      {
        inputs: [{ data: { image: { base64: base64Image } } }],
      },
      {
        headers: {
          Authorization: `Key ${CLARIFAI_API_KEY}`,
          "Content-Type": "application/json",
        },
      }
    );

    const concepts = response.data.outputs[0].data.concepts || [];
    return concepts
      .filter((concept: any) => concept.value > 0.7)
      .map((concept: any) => concept.name.toLowerCase());
  } catch (error) {
    console.error("Clarifai API Error:", error);
    throw error;
  }
}

export async function detectIngredientsWithOpenAI(
  imageUri: string
): Promise<string[]> {
  return [];
}

export async function detectIngredientsWithClaude(
  imageUri: string
): Promise<string[]> {
  return [];
}

export async function detectIngredients(imageUri: string): Promise<string[]> {
  console.log("Starting ingredient detection via Clarifai...");
  try {
    const ingredients = await detectIngredientsWithClarifai(imageUri);
    if (ingredients.length > 0) {
      return deduplicateAndClean(ingredients);
    }
  } catch (error) {
    console.error("Clarifai failed.");
  }
  throw new Error("Unable to detect ingredients. Please try again.");
}

function deduplicateAndClean(ingredients: string[]): string[] {
  const unique = Array.from(new Set(ingredients));
  return unique
    .map((i) => i.replace(/[^\w\s-]/g, "").trim())
    .filter((i) => i.length > 2)
    .sort();
}

export async function detectIngredientsMock(
  imageUri: string
): Promise<string[]> {
  await new Promise((resolve) => setTimeout(resolve, 2000));
  return ["tomatoes", "lettuce", "eggs", "milk"];
}
