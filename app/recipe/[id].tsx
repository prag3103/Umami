import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import { Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Colors } from "../../constants/Colors";

export default function RecipeDetails() {
  const { id } = useLocalSearchParams();
  const [details, setDetails] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const getDetails = async () => {
      try {
        const res = await axios.get(
          `https://api.spoonacular.com/recipes/${id}/information?apiKey=48d104c7c2994ddab5723c0c6f93520e`,
        );
        setDetails(res.data);
      } catch (error) {
        console.error("Error fetching recipe details:", error);
      } finally {
        setLoading(false);
      }
    };
    getDetails();
  }, [id]);

  //savetoLibarary function
  const saveToLibrary = async () => {
    try {
      const existingData = await AsyncStorage.getItem("umami_library");
      let library = existingData ? JSON.parse(existingData) : [];

      //check if it is already saved
      const isAlreadySaved = library.some(
        (item: any) => item.id === details.id,
      );

      if (isAlreadySaved) {
        Alert.alert("Already been saved ");
        return;
      }

      //save essentiel info for the library
      const recipeToSave = {
        id: details.id,
        title: details.title,
        image: details.image,
        usedIngredientCount: details.usedIngredientCount || 0,
      };

      library.push(recipeToSave);
      await AsyncStorage.setItem("Umami_library", JSON.stringify(library));
      Alert.alert("successfully saved! Recipe has been added to your library");
    } catch (e) {
      Alert.alert("Error", "Failed to save your recipe");
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: "center" }]}>
        <ActivityIndicator size="large" color="#E67E22" />
        <Text style={styles.loadingText}>Fetching Umami's goodness...</Text>
      </View>
    );
  }

  if (!details) return <Text>Recipe not found.</Text>;

  // Clean HTML tags and split instructions into steps
  const cleanInstructions = details.instructions
    ? details.instructions
        .replace(/<[^>]*>?/gm, "")
        .split(". ")
        .filter((s: string) => s.trim() !== "")
    : [];

  return (
    <ScrollView style={styles.container}>
      {/* Custom Header Title */}
      <Stack.Screen
        options={{
          title: "Recipe Details",
          headerTintColor: Colors.light.text,
          headerRight: () => (
            <TouchableOpacity
              onPress={saveToLibrary}
              style={{ marginRight: 15 }}
            >
              <Ionicons
                name="heart-outline"
                size={26}
                color={Colors.light.text}
              />
            </TouchableOpacity>
          ),
        }}
      />

      <Image source={{ uri: details.image }} style={styles.image} />

      <View style={styles.content}>
        <Text style={styles.title}>{details.title}</Text>

        {/* Adding a Video Link button */}

        <TouchableOpacity style={styles.saveButton} onPress={saveToLibrary}>
          <Ionicons name="bookmark-outline" size={20} color="white" />
          <Text style={styles.saveButtonText}>Save to Recipe Library</Text>
        </TouchableOpacity>

        {/* Video / Source Link BUTTON */}
        {details.sourceUrl && (
          <TouchableOpacity
            style={styles.videoButton}
            onPress={() => Linking.openURL(details.sourceUrl)}
          >
            <Text style={styles.videoButtonText}>Watch Full Cooking Video</Text>
          </TouchableOpacity>
        )}

        <View style={styles.divider} />

        <Text style={styles.sectionHeader}>Instructions</Text>
        {cleanInstructions.length > 0 ? (
          cleanInstructions.map((step: string, index: number) => (
            <View key={index} style={styles.stepContainer}>
              <Text style={styles.stepNumber}>{index + 1}</Text>
              <Text style={styles.stepText}>{step.trim()}.</Text>
            </View>
          ))
        ) : (
          <Text style={styles.stepText}>
            No instructions provided for this recipe.
          </Text>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFDE1", // Your Pale Yellow
  },
  image: {
    width: "100%",
    height: 300,
    backgroundColor: "#f0f0f0",
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  title: {
    fontSize: 26,
    fontWeight: "bold",
    color: Colors.light.text, // Dark Blue
    marginBottom: 15,
  },
  videoButton: {
    backgroundColor: "#E67E22", // Umami Orange
    padding: 16,
    borderRadius: 12,
    marginTop: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  videoButtonText: {
    color: "white",
    textAlign: "center",
    fontWeight: "bold",
    fontSize: 16,
  },
  divider: {
    height: 1,
    backgroundColor: "#DDD",
    marginVertical: 25,
  },
  sectionHeader: {
    fontSize: 20,
    fontWeight: "700",
    color: Colors.light.text,
    marginBottom: 15,
  },
  loadingText: {
    textAlign: "center",
    marginTop: 10,
    color: Colors.light.text,
    fontSize: 16,
  },
  stepContainer: {
    flexDirection: "row",
    marginBottom: 15,
    alignItems: "flex-start",
  },
  stepNumber: {
    backgroundColor: Colors.light.tint, // Sage Green
    color: "white",
    width: 24,
    height: 24,
    borderRadius: 12,
    textAlign: "center",
    overflow: "hidden",
    marginRight: 12,
    fontWeight: "bold",
    fontSize: 14,
    lineHeight: 24,
  },
  stepText: {
    flex: 1,
    fontSize: 16,
    lineHeight: 24,
    color: Colors.light.text,
  },
  saveButton: {
    flexDirection: "row",
    backgroundColor: Colors.light.tint,
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 15,
  },
  saveButtonText: {
    color: "white",
    fontWeight: "bold",
    marginLeft: 10,
    fontSize: 16,
  },
});
