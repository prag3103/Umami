import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { useEffect, useState } from "react";
import {
  Alert,
  Image,
  ImageBackground,
  Linking,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

export default function RecipeCard({
  id,
  title,
  image,
  usedIngredientCount,
  sourceUrl,
  onPress,
}: any) {
  // CONSTRUCTING THE GHIBLI PROMPT
  const ghibliPrompt = encodeURIComponent(
    `Studio Ghibli food style, hand painted water color illustration of ${title}, vibrant colours, cozy anime setting, white background`,
  );

  // 1. Constructing the AI URL
  const aiIllustrationURL = `https://image.pollinations.ai/prompt/${ghibliPrompt}?width=512&height=512&nologo=true`;

  const [isSaved, setIsSaved] = useState(false);

  // Check if saved on mount
  useEffect(() => {
    const checkSavedStatus = async () => {
      try {
        const data = await AsyncStorage.getItem("umami_library");
        if (data) {
          const library = JSON.parse(data);
          const exists = library.some((recipe: any) => recipe.id === id);
          setIsSaved(exists);
        }
      } catch (error) {
        console.error("Error checking saved status", error);
      }
    };
    checkSavedStatus();
  }, [id]);

  // LOGIC: Open the external recipe/video link directly
  const handleOpenLink = async () => {
    const url =
      sourceUrl ||
      `https://spoonacular.com/recipes/${title.replace(/ /g, "-")}-${id}`;

    const supported = await Linking.canOpenURL(url);
    if (supported) {
      await Linking.openURL(url);
    } else {
      Alert.alert("Error", "This link cannot be opened.");
    }
  };

  // LOGIC: Save to Library Toggle
  const toggleSave = async () => {
    try {
      const data = await AsyncStorage.getItem("umami_library");
      let library = data ? JSON.parse(data) : [];

      if (!isSaved) {
        // Add to Library
        const newRecipe = {
          id,
          title,
          image,
          usedIngredientCount,
          sourceUrl,
          savedAt: Date.now(),
        };
        library.push(newRecipe);
        setIsSaved(true);
        console.log(`Recipe ${id} saved to Library.`);
      } else {
        // Remove from Library
        library = library.filter((recipe: any) => recipe.id !== id);
        setIsSaved(false);
        console.log(`Recipe ${id} removed from Library.`);
      }

      await AsyncStorage.setItem("umami_library", JSON.stringify(library));
    } catch (error) {
      console.error("Error toggling save", error);
      Alert.alert("Error", "Could not update your library.");
    }
  };

  return (
    <TouchableOpacity
      style={styles.cardContainer}
      onPress={onPress}
      activeOpacity={0.9}
    >
      <ImageBackground
        source={require("../assets/images/index_card.png")}
        style={styles.cardBackground}
        imageStyle={{ resizeMode: "stretch" }}
      >
        <View style={styles.cardContentLayout}>
          <View style={styles.imageWrapper}>
            <View style={styles.imageFrame}>
              <Image source={{ uri: image }} style={styles.recipeImage} />
              <Ionicons
                name="attach"
                size={22}
                color="#444"
                style={styles.clipIcon}
              />
            </View>
          </View>

          <View style={styles.detailsArea}>
            <View style={styles.titleRow}>
              <Text
                style={[styles.cardTitle, { fontFamily: "Caveat-Bold" }]}
                numberOfLines={2}
                ellipsizeMode="tail"
              >
                {title}
              </Text>
            </View>

            <View style={styles.cardFooter}>
              <Text style={[styles.matchText, { fontFamily: "Caveat" }]}>
                Matches {usedIngredientCount} items
              </Text>
            </View>
          </View>

          {/* ACTION BUTTONS POSITIONED TO THE RIGHT */}
          <View style={styles.buttonStack}>
            {/* SAVING FEATURE: Toggles heart icon */}
            <TouchableOpacity onPress={toggleSave} style={styles.heartButton}>
              <Ionicons
                name={isSaved ? "heart" : "heart-outline"}
                size={22}
                color={isSaved ? "#E74C3C" : "#E67E22"}
              />
            </TouchableOpacity>

            {/* LINK FEATURE: Opens Browser directly */}
            <TouchableOpacity style={styles.linkBox} onPress={handleOpenLink}>
              <Text style={styles.linkText}>LINK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ImageBackground>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  cardContainer: {
    height: 160,
    width: "100%",
    alignItems: "center",
    marginBottom: 25,
  },
  cardBackground: {
    width: "90%",
    height: "100%",
    paddingHorizontal: 20,
    justifyContent: "center",
  },
  cardContentLayout: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 5,
  },
  imageWrapper: {
    width: 95,
    alignItems: "center",
    justifyContent: "center",
  },
  imageFrame: {
    width: 80,
    height: 80,
    backgroundColor: "#fff",
    padding: 2,
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: { width: 1, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
  },
  recipeImage: { width: "100%", height: "100%" },
  clipIcon: {
    position: "absolute",
    top: -12,
    left: "25%",
    transform: [{ rotate: "35deg" }],
  },
  detailsArea: {
    flex: 1,
    paddingLeft: 15,
    justifyContent: "space-between",
    paddingVertical: 10,
  },
  titleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  cardTitle: {
    fontSize: 22,
    color: "#2C3E50",
    flex: 1,
    flexWrap: "wrap",
    paddingRight: 5,
  },
  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
  },
  matchText: { fontSize: 17, color: "#7F8C8D", flex: 1 },
  buttonStack: {
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingRight: 25,
    marginLeft: 10,
  },
  heartButton: {
    padding: 4,
  },
  linkBox: {
    borderWidth: 1.5,
    borderColor: "#333",
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 3,
    minWidth: 50,
    alignItems: "center",
  },
  linkText: {
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 0.5,
    color: "#333",
  },
});
