import RecipeCard from "@/components/RecipeCard";
import { Colors } from "@/constants/Colors";
import { Ionicons } from "@expo/vector-icons";
import { FlashList } from "@shopify/flash-list";
import { CameraView, useCameraPermissions } from "expo-camera";
import React, { useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { fetchRecipesByPantry } from "../../services/recipeApi";
import { detectIngredientsMock } from "../../services/visionApi";

export default function FridgeScanScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const [showCamera, setShowCamera] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [detectedIngredients, setDetectedIngredients] = useState<string[]>([]);
  const [recipes, setRecipes] = useState<any[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isLoadingRecipes, setIsLoadingRecipes] = useState(false);
  const cameraRef = useRef<CameraView>(null);

  const handleOpenCamera = async () => {
    if (!permission) {
      const result = await requestPermission();
      if (!result.granted) {
        Alert.alert(
          "Camera Permission",
          "Camera access is required to scan your fridge."
        );
        return;
      }
    }

    if (!permission.granted) {
      const result = await requestPermission();
      if (!result.granted) {
        Alert.alert(
          "Camera Permission",
          "Camera access is required to scan your fridge."
        );
        return;
      }
    }

    setShowCamera(true);
  };

  const handleTakePicture = async () => {
    if (cameraRef.current) {
      try {
        const photo = await cameraRef.current.takePictureAsync();
        if (photo?.uri) {
          setCapturedImage(photo.uri);
          setShowCamera(false);
          analyzeImage(photo.uri);
        }
      } catch (error) {
        console.error("Error taking picture:", error);
        Alert.alert("Error", "Failed to capture image. Please try again.");
      }
    }
  };

  const analyzeImage = async (imageUri: string) => {
    setIsAnalyzing(true);
    setDetectedIngredients([]);
    setRecipes([]);

    try {
      // Use real AI detection (or mock for testing)
      // Change to detectIngredients(imageUri) when you have API keys
      const ingredients = await detectIngredientsMock(imageUri);

      // Uncomment this line when you have API keys configured:
      // const ingredients = await detectIngredients(imageUri);

      if (ingredients.length === 0) {
        Alert.alert(
          "No Ingredients Found",
          "We couldn't detect any ingredients. Please try taking another photo with better lighting."
        );
        setIsAnalyzing(false);
        return;
      }

      setDetectedIngredients(ingredients);
      setIsAnalyzing(false);

      // Automatically fetch recipes
      fetchRecipes(ingredients);
    } catch (error: any) {
      console.error("Error analyzing image:", error);
      setIsAnalyzing(false);
      Alert.alert(
        "Analysis Failed",
        error.message || "Failed to analyze image. Please try again."
      );
    }
  };

  const fetchRecipes = async (ingredients: string[]) => {
    setIsLoadingRecipes(true);
    try {
      const results = await fetchRecipesByPantry(ingredients);
      setRecipes(results);

      if (results.length === 0) {
        Alert.alert(
          "No Recipes Found",
          "We couldn't find recipes with these ingredients. Try adding more items to your fridge!"
        );
      }
    } catch (error) {
      console.error("Error fetching recipes:", error);
      Alert.alert("Error", "Failed to fetch recipes. Please try again.");
    } finally {
      setIsLoadingRecipes(false);
    }
  };

  const handleRemoveIngredient = (ingredient: string) => {
    const updated = detectedIngredients.filter((ing) => ing !== ingredient);
    setDetectedIngredients(updated);
    if (updated.length > 0) {
      fetchRecipes(updated);
    } else {
      setRecipes([]);
    }
  };

  const handleAddIngredient = () => {
    Alert.prompt("Add Ingredient", "Enter an ingredient name:", (text) => {
      if (text && text.trim()) {
        const newIngredient = text.trim().toLowerCase();
        if (!detectedIngredients.includes(newIngredient)) {
          const updated = [...detectedIngredients, newIngredient];
          setDetectedIngredients(updated);
          fetchRecipes(updated);
        }
      }
    });
  };

  const handleRetake = () => {
    setCapturedImage(null);
    setDetectedIngredients([]);
    setRecipes([]);
    setShowCamera(true);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={[styles.headerText, { fontFamily: "BungeeOutline" }]}>
            FRIDGE SCAN
          </Text>
          <Text style={[styles.subHeaderText, { fontFamily: "Caveat" }]}>
            🤖 AI-Powered Ingredient Detection
          </Text>
        </View>

        {/* Camera Modal */}
        <Modal visible={showCamera} animationType="slide">
          <View style={styles.cameraContainer}>
            <CameraView ref={cameraRef} style={styles.camera} facing="back">
              <View style={styles.cameraOverlay}>
                <TouchableOpacity
                  style={styles.closeButton}
                  onPress={() => setShowCamera(false)}
                >
                  <Ionicons name="close" size={32} color="#FFFFFF" />
                </TouchableOpacity>

                <View style={styles.cameraInstructions}>
                  <Text style={styles.instructionText}>
                    📸 Position your fridge in the frame
                  </Text>
                  <Text style={styles.instructionSubtext}>
                    Make sure ingredients are visible
                  </Text>
                </View>

                <View style={styles.cameraControls}>
                  <TouchableOpacity
                    style={styles.captureButton}
                    onPress={handleTakePicture}
                  >
                    <View style={styles.captureButtonInner} />
                  </TouchableOpacity>
                </View>
              </View>
            </CameraView>
          </View>
        </Modal>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Scan Button / Image Preview */}
          {!capturedImage ? (
            <View>
              <TouchableOpacity
                style={styles.scanButton}
                onPress={handleOpenCamera}
              >
                <Ionicons name="camera" size={60} color="#E67E22" />
                <Text
                  style={[styles.scanButtonText, { fontFamily: "Caveat-Bold" }]}
                >
                  Scan Your Fridge
                </Text>
                <Text
                  style={[styles.scanButtonSubtext, { fontFamily: "Caveat" }]}
                >
                  Tap to open camera
                </Text>
              </TouchableOpacity>

              <View style={styles.infoBox}>
                <Ionicons name="information-circle" size={24} color="#E67E22" />
                <Text style={[styles.infoText, { fontFamily: "Caveat" }]}>
                  AI will analyze your photo and identify ingredients
                  automatically!
                </Text>
              </View>
            </View>
          ) : (
            <View style={styles.imagePreviewContainer}>
              <Image
                source={{ uri: capturedImage }}
                style={styles.imagePreview}
              />
              <TouchableOpacity
                style={styles.retakeButton}
                onPress={handleRetake}
              >
                <Ionicons name="camera-reverse" size={20} color="#FFFFFF" />
                <Text
                  style={[
                    styles.retakeButtonText,
                    { fontFamily: "Caveat-Bold" },
                  ]}
                >
                  Retake Photo
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Analyzing State */}
          {isAnalyzing && (
            <View style={styles.analyzingContainer}>
              <ActivityIndicator size="large" color="#E67E22" />
              <Text
                style={[styles.analyzingText, { fontFamily: "Caveat-Bold" }]}
              >
                🤖 AI is analyzing your fridge...
              </Text>
              <Text style={[styles.analyzingSubtext, { fontFamily: "Caveat" }]}>
                This may take a few seconds
              </Text>
            </View>
          )}

          {/* Detected Ingredients */}
          {detectedIngredients.length > 0 && !isAnalyzing && (
            <View style={styles.ingredientsContainer}>
              <View style={styles.ingredientsHeader}>
                <Text
                  style={[
                    styles.ingredientsTitle,
                    { fontFamily: "Caveat-Bold" },
                  ]}
                >
                  🥗 Detected Ingredients ({detectedIngredients.length})
                </Text>
                <TouchableOpacity
                  style={styles.addButton}
                  onPress={handleAddIngredient}
                >
                  <Ionicons name="add-circle" size={28} color="#27AE60" />
                </TouchableOpacity>
              </View>
              <View style={styles.ingredientsList}>
                {detectedIngredients.map((ingredient, index) => (
                  <View key={index} style={styles.ingredientChip}>
                    <Text
                      style={[styles.ingredientText, { fontFamily: "Caveat" }]}
                    >
                      {ingredient}
                    </Text>
                    <TouchableOpacity
                      onPress={() => handleRemoveIngredient(ingredient)}
                    >
                      <Ionicons name="close-circle" size={20} color="#E74C3C" />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Loading Recipes */}
          {isLoadingRecipes && (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#E67E22" />
              <Text style={[styles.loadingText, { fontFamily: "Caveat" }]}>
                Finding delicious recipes for you...
              </Text>
            </View>
          )}

          {/* Recipes */}
          {recipes.length > 0 && !isLoadingRecipes && (
            <View style={styles.recipesContainer}>
              <Text
                style={[styles.recipesTitle, { fontFamily: "Caveat-Bold" }]}
              >
                🍽️ Recipes You Can Make ({recipes.length})
              </Text>
              <View style={styles.recipesList}>
                <FlashList
                  data={recipes}
                  estimatedItemSize={185}
                  keyExtractor={(item) => item.id.toString()}
                  renderItem={({ item }) => (
                    <RecipeCard
                      id={item.id}
                      title={item.title}
                      image={item.image}
                      usedIngredientCount={item.usedIngredientCount}
                    />
                  )}
                  scrollEnabled={false}
                />
              </View>
            </View>
          )}

          {/* Empty State */}
          {detectedIngredients.length === 0 &&
            !isAnalyzing &&
            !capturedImage && (
              <View style={styles.emptyState}>
                <Ionicons name="scan-outline" size={80} color="#E0E0E0" />
                <Text
                  style={[styles.emptyStateText, { fontFamily: "Caveat-Bold" }]}
                >
                  No Scan Yet
                </Text>
                <Text
                  style={[styles.emptyStateSubtext, { fontFamily: "Caveat" }]}
                >
                  Scan your fridge and let AI discover what you can cook!
                </Text>
              </View>
            )}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  container: {
    flex: 1,
  },
  header: {
    backgroundColor: "#D9D9D9",
    padding: 20,
    paddingTop: 60,
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: "#ccc",
  },
  headerText: {
    fontSize: 28,
    color: "#555",
    letterSpacing: 2,
    marginBottom: 5,
  },
  subHeaderText: {
    fontSize: 18,
    color: "#666",
    textAlign: "center",
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  scanButton: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 40,
    alignItems: "center",
    borderWidth: 2,
    borderColor: "#E67E22",
    borderStyle: "dashed",
    marginBottom: 20,
  },
  scanButtonText: {
    fontSize: 24,
    color: "#E67E22",
    marginTop: 10,
  },
  scanButtonSubtext: {
    fontSize: 16,
    color: "#999",
    marginTop: 5,
  },
  infoBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFF5E6",
    padding: 15,
    borderRadius: 12,
    gap: 10,
    borderWidth: 1,
    borderColor: "#FFE0B2",
  },
  infoText: {
    flex: 1,
    fontSize: 16,
    color: "#666",
  },
  cameraContainer: {
    flex: 1,
    backgroundColor: "#000000",
  },
  camera: {
    flex: 1,
  },
  cameraOverlay: {
    flex: 1,
    backgroundColor: "transparent",
  },
  closeButton: {
    position: "absolute",
    top: 50,
    right: 20,
    backgroundColor: "rgba(0,0,0,0.5)",
    borderRadius: 25,
    padding: 10,
  },
  cameraInstructions: {
    position: "absolute",
    top: 100,
    left: 0,
    right: 0,
    alignItems: "center",
  },
  instructionText: {
    fontSize: 18,
    color: "#FFFFFF",
    backgroundColor: "rgba(0,0,0,0.6)",
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    fontFamily: "Caveat-Bold",
  },
  instructionSubtext: {
    fontSize: 14,
    color: "#FFFFFF",
    backgroundColor: "rgba(0,0,0,0.6)",
    paddingHorizontal: 15,
    paddingVertical: 5,
    borderRadius: 15,
    marginTop: 10,
    fontFamily: "Caveat",
  },
  cameraControls: {
    position: "absolute",
    bottom: 50,
    left: 0,
    right: 0,
    alignItems: "center",
  },
  captureButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 5,
    borderColor: "#E67E22",
  },
  captureButtonInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#E67E22",
  },
  imagePreviewContainer: {
    marginBottom: 20,
  },
  imagePreview: {
    width: "100%",
    height: 300,
    borderRadius: 15,
    marginBottom: 10,
  },
  retakeButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#E67E22",
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 25,
    gap: 8,
  },
  retakeButtonText: {
    fontSize: 18,
    color: "#FFFFFF",
  },
  analyzingContainer: {
    backgroundColor: "#FFF5E6",
    padding: 30,
    borderRadius: 15,
    alignItems: "center",
    marginBottom: 20,
    borderWidth: 2,
    borderColor: "#E67E22",
  },
  analyzingText: {
    fontSize: 22,
    color: "#E67E22",
    marginTop: 15,
  },
  analyzingSubtext: {
    fontSize: 16,
    color: "#999",
    marginTop: 5,
  },
  ingredientsContainer: {
    backgroundColor: "#FFFFFF",
    borderRadius: 15,
    padding: 20,
    marginBottom: 20,
    elevation: 2,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 5,
  },
  ingredientsHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 15,
  },
  ingredientsTitle: {
    fontSize: 24,
    color: "#2C3E50",
  },
  addButton: {
    padding: 5,
  },
  ingredientsList: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  ingredientChip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFDE1",
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#E67E22",
    gap: 8,
  },
  ingredientText: {
    fontSize: 18,
    color: "#2C3E50",
  },
  loadingContainer: {
    backgroundColor: "#FFF5E6",
    padding: 30,
    borderRadius: 15,
    alignItems: "center",
    marginBottom: 20,
  },
  loadingText: {
    fontSize: 20,
    color: "#E67E22",
    marginTop: 15,
  },
  recipesContainer: {
    marginBottom: 20,
  },
  recipesTitle: {
    fontSize: 24,
    color: "#2C3E50",
    marginBottom: 15,
  },
  recipesList: {
    minHeight: 200,
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: 60,
  },
  emptyStateText: {
    fontSize: 26,
    color: "#999",
    marginTop: 20,
  },
  emptyStateSubtext: {
    fontSize: 18,
    color: "#BBB",
    marginTop: 10,
    textAlign: "center",
    paddingHorizontal: 40,
  },
});
