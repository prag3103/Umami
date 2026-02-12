import { Ionicons } from "@expo/vector-icons";
import { useIsFocused } from "@react-navigation/native";
import { FlashList as BaseFlashList } from "@shopify/flash-list";
import { Audio } from "expo-av";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  ImageBackground,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import Reanimated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";

import GateOverlay from "@/components/GateOverlay";
import RecipeCard from "@/components/RecipeCard";
import { Fonts } from "@/constants/fonts";
import { fetchRecipesByPantry } from "../../services/recipeApi";

const FlashList = BaseFlashList as any;

// Updated Interface to include sourceUrl
interface Recipe {
  id: number;
  title: string;
  usedIngredientCount: number;
  image: string;
  sourceUrl?: string;
}

export default function PantryScreen() {
  const isFocused = useIsFocused();
  const [ingredient, setIngredient] = useState("");
  const [pantryList, setPantryList] = useState<string[]>([]);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(false);
  const [showGate, setShowGate] = useState(true);
  const shakeOffset = useSharedValue(0);

  const scrollY = useRef(new Animated.Value(0)).current;
  const flatListRef = useRef<any>(null);

  const notepadOpacity = scrollY.interpolate({
    inputRange: [0, 200],
    outputRange: [1, 0],
    extrapolate: "clamp",
  });

  const notepadTranslateY = scrollY.interpolate({
    inputRange: [0, 200],
    outputRange: [0, -50],
    extrapolate: "clamp",
  });

  useEffect(() => {
    if (isFocused) setShowGate(true);
  }, [isFocused]);

  async function playCrumpleSound() {
    try {
      const { sound } = await Audio.Sound.createAsync(
        require("../../assets/sounds/crumple.mp3"),
      );
      await sound.playAsync();
      sound.setOnPlaybackStatusUpdate((status) => {
        if (status.isLoaded && status.didJustFinish) sound.unloadAsync();
      });
    } catch (error) {
      console.log(error);
    }
  }

  const clearNotepad = () => {
    if (pantryList.length === 0) return;
    shakeOffset.value = withSequence(
      withRepeat(withTiming(6, { duration: 40 }), 5, true),
      withTiming(0, { duration: 40 }),
    );
    playCrumpleSound();
    setTimeout(() => {
      setPantryList([]);
      setRecipes([]);
    }, 250);
  };

  const animatedNotepadStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shakeOffset.value }],
  }));

  const addIngredient = () => {
    if (ingredient.trim()) {
      setPantryList([...pantryList, ingredient.trim()]);
      setIngredient("");
      flatListRef.current?.scrollToOffset({ offset: 0, animated: true });
    }
  };

  const handleFindRecipes = async () => {
    if (pantryList.length === 0)
      return Alert.alert("Wait!", "Add ingredients first");
    setLoading(true);
    try {
      const results = await fetchRecipesByPantry(pantryList);
      setRecipes(results);
    } catch (error) {
      Alert.alert("Error", "Could not fetch recipes.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      {showGate && (
        <GateOverlay onAnimationComplete={() => setShowGate(false)} />
      )}

      <View style={styles.stickyHeader}>
        <View style={styles.headerArea}>
          <Text style={[styles.title, { fontFamily: Fonts.heading }]}>
            Pantry Magic
          </Text>
        </View>

        <View style={styles.inputSection}>
          <View style={styles.inputBarWrapper}>
            <TextInput
              style={[styles.handwritingInput, { fontFamily: Fonts.regular }]}
              placeholder="Add Ingredients"
              placeholderTextColor="#888"
              value={ingredient}
              onChangeText={setIngredient}
              onSubmitEditing={addIngredient}
              onFocus={() =>
                flatListRef.current?.scrollToOffset({
                  offset: 0,
                  animated: true,
                })
              }
            />
            <TouchableOpacity
              style={styles.miniAddButton}
              onPress={addIngredient}
            >
              <Ionicons name="add" size={20} color="white" />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <Animated.FlatList
        ref={flatListRef}
        data={recipes}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={{ paddingBottom: 40 }}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: false },
        )}
        ListHeaderComponent={
          <View style={{ alignItems: "center" }}>
            <TouchableOpacity
              style={styles.clearTextButton}
              onPress={clearNotepad}
            >
              <Text style={[styles.clearText, { fontFamily: Fonts.regular }]}>
                clear
              </Text>
            </TouchableOpacity>

            <Animated.View
              style={[
                styles.notepadPositioner,
                {
                  opacity: notepadOpacity,
                  transform: [{ translateY: notepadTranslateY }],
                },
              ]}
            >
              <Reanimated.View
                style={[styles.notepadContainer, animatedNotepadStyle]}
              >
                <ImageBackground
                  source={require("../../assets/images/notebook.jpg")}
                  style={styles.notepadBackground}
                  imageStyle={{ resizeMode: "stretch", borderRadius: 10 }}
                >
                  <View style={styles.listArea}>
                    {pantryList.map((item, index) => (
                      <Text
                        key={index}
                        style={[styles.noteText, { fontFamily: Fonts.regular }]}
                      >
                        {index + 1}. {item}
                      </Text>
                    ))}
                  </View>
                </ImageBackground>
              </Reanimated.View>
            </Animated.View>

            <View style={styles.buttonArea}>
              <TouchableOpacity
                style={styles.magicButton}
                onPress={handleFindRecipes}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <Text
                    style={[
                      styles.magicButtonText,
                      { fontFamily: Fonts.bold },
                    ]}
                  >
                    Find Recipes
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <RecipeCard
            id={item.id}
            title={item.title}
            image={item.image}
            usedIngredientCount={item.usedIngredientCount}
            sourceUrl={item.sourceUrl} // Passes URL to card
          />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FFFDE1" },
  stickyHeader: {
    backgroundColor: "#FFFDE1",
    paddingTop: 50,
    zIndex: 10,
    paddingBottom: 5,
  },
  title: { fontSize: 42, color: "#E67E22" },
  notepadPositioner: {
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  notepadContainer: {
    width: 250,
    height: 320,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    elevation: 8,
    overflow: "hidden",
  },
  notepadBackground: {
    width: "100%",
    height: "100%",
    paddingTop: 45,
    paddingHorizontal: 40,
  },
  noteText: { fontSize: 22, color: "black", marginBottom: 10 },
  headerArea: { alignItems: "center", marginBottom: 20 },
  inputSection: { alignItems: "center", marginBottom: 10 },
  inputBarWrapper: {
    flexDirection: "row",
    backgroundColor: "white",
    borderRadius: 8,
    paddingHorizontal: 15,
    alignItems: "center",
    width: "85%",
    borderWidth: 1,
    borderColor: "#ddd",
  },
  miniAddButton: { backgroundColor: "#A3B18A", borderRadius: 6, padding: 4 },
  clearTextButton: {
    alignSelf: "flex-end",
    marginRight: "12%",
    marginTop: 2,
    marginBottom: 5,
  },
  clearText: { fontSize: 16, color: "#5D6D7E" },
  listArea: { width: "100%" },
  buttonArea: { alignItems: "center", marginBottom: 25 },
  magicButton: {
    backgroundColor: "#D35400",
    paddingVertical: 14,
    paddingHorizontal: 45,
    borderRadius: 8,
  },
  magicButtonText: { color: "white", fontSize: 20 },
  handwritingInput: { flex: 1, fontSize: 20, color: "#2C3E50", height: 45 },
});