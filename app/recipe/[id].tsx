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
  useColorScheme, // This is now safely imported
} from "react-native";
import { Colors } from "../../constants/Colors";

export default function RecipeDetails() {
  const { id } = useLocalSearchParams();
  const colorScheme = useColorScheme();
  // Fallback to light theme if scheme is null/undefined
  const theme = Colors[colorScheme ?? "light"];

  const [details, setDetails] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const getDetails = async () => {
      try {
        const res = await axios.get(
          `https://api.spoonacular.com/recipes/${id}/information?apiKey=48d104c7c2994ddab5723c0c6f93520e`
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

  const saveToLibrary = async () => {
    try {
      // Standardized to lowercase 'umami_library' for consistency
      const existingData = await AsyncStorage.getItem("umami_library");
      let library = existingData ? JSON.parse(existingData) : [];

      const isAlreadySaved = library.some(
        (item: any) => item.id === details.id
      );

      if (isAlreadySaved) {
        Alert.alert("Already Saved", "This recipe is already in your library.");
        return;
      }

      const recipeToSave = {
        id: details.id,
        title: details.title,
        image: details.image,
        usedIngredientCount: details.usedIngredientCount || 0,
      };

      library.push(recipeToSave);
      await AsyncStorage.setItem("umami_library", JSON.stringify(library));
      Alert.alert("Success", "Recipe has been added to your library!");
    } catch (e) {
      Alert.alert("Error", "Failed to save your recipe");
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: "center" }]}>
        <ActivityIndicator size="large" color="#E67E22" />
        <Text style={[styles.loadingText, { color: theme.text }]}>
          Fetching Umami's goodness...
        </Text>
      </View>
    );
  }

  if (!details)
    return (
      <View style={styles.container}>
        <Text>Recipe not found.</Text>
      </View>
    );

  const cleanInstructions = details.instructions
    ? details.instructions
        .replace(/<[^>]*>?/gm, "")
        .split(". ")
        .filter((s: string) => s.trim() !== "")
    : [];

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.background }]}
    >
      <Stack.Screen
        options={{
          title: "Recipe Details",
          headerTintColor: theme.text,
          headerRight: () => (
            <TouchableOpacity
              onPress={saveToLibrary}
              style={{ marginRight: 15 }}
            >
              <Ionicons name="heart-outline" size={26} color={theme.text} />
            </TouchableOpacity>
          ),
        }}
      />

      <Image source={{ uri: details.image }} style={styles.image} />

      <View style={styles.content}>
        <Text style={[styles.title, { color: theme.text }]}>
          {details.title}
        </Text>

        <TouchableOpacity
          style={[styles.saveButton, { backgroundColor: theme.tint }]}
          onPress={saveToLibrary}
        >
          <Ionicons name="bookmark-outline" size={20} color="white" />
          <Text style={styles.saveButtonText}>Save to Recipe Library</Text>
        </TouchableOpacity>

        {details.sourceUrl && (
          <TouchableOpacity
            style={styles.videoButton}
            onPress={() => Linking.openURL(details.sourceUrl)}
          >
            <Text style={styles.videoButtonText}>Watch Full Cooking Video</Text>
          </TouchableOpacity>
        )}

        <View style={styles.divider} />

        <Text style={[styles.sectionHeader, { color: theme.text }]}>
          Instructions
        </Text>
        {cleanInstructions.length > 0 ? (
          cleanInstructions.map((step: string, index: number) => (
            <View key={index} style={styles.stepContainer}>
              <Text
                style={[styles.stepNumber, { backgroundColor: theme.tint }]}
              >
                {index + 1}
              </Text>
              <Text style={[styles.stepText, { color: theme.text }]}>
                {step.trim()}.
              </Text>
            </View>
          ))
        ) : (
          <Text style={[styles.stepText, { color: theme.text }]}>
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
    marginBottom: 15,
  },
  videoButton: {
    backgroundColor: "#E67E22",
    padding: 16,
    borderRadius: 12,
    marginTop: 5,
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
    marginBottom: 15,
  },
  loadingText: {
    textAlign: "center",
    marginTop: 10,
    fontSize: 16,
  },
  stepContainer: {
    flexDirection: "row",
    marginBottom: 15,
    alignItems: "flex-start",
  },
  stepNumber: {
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
  },
  saveButton: {
    flexDirection: "row",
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
