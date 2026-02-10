import RecipeCard from "@/components/RecipeCard";
import { Ionicons } from "@expo/vector-icons";
import { FlashList } from "@shopify/flash-list";
import React, { useEffect, useState } from "react";
import {
    ActivityIndicator,
    Image,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { fetchComplexRecipes } from "../../services/recipeApi";

export default function GroceryScreen() {
  const [search, setSearch] = useState("");
  const [recipes, setRecipes] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [selectedRecipe, setSelectedRecipe] = useState<any>(null);

  // FILTER STATES
  const [cuisine, setCuisine] = useState("");
  const [diet, setDiet] = useState("");
  const [allergy, setAllergy] = useState("");
  const [maxTime, setMaxTime] = useState(60);
  const [showFilters, setShowFilters] = useState(false);

  // Trigger search whenever any filter state changes
  useEffect(() => {
    handleSearch();
  }, [cuisine, diet, allergy]);

  const handleSearch = async () => {
    setLoading(true);
    try {
      const results = await fetchComplexRecipes(
        search,
        cuisine,
        diet,
        allergy,
        maxTime,
      );
      setRecipes(results);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleLoadMore = async () => {
    setLoadingMore(true);
    try {
      const moreResults = await fetchComplexRecipes(
        search,
        cuisine,
        diet,
        allergy,
        maxTime,
      );
      setRecipes((prevRecipes) => [...prevRecipes, ...moreResults]);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingMore(false);
    }
  };

  if (selectedRecipe) {
    return (
      <View style={styles.container}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => setSelectedRecipe(null)}
        >
          <Ionicons name="arrow-back" size={30} color="#E67E22" />
        </TouchableOpacity>
        <Text style={[styles.recipeTitle, { fontFamily: "Caveat-Bold" }]}>
          {selectedRecipe.title}
        </Text>
        <ScrollView contentContainerStyle={styles.groceryPaper}>
          {(
            selectedRecipe.extendedIngredients ||
            selectedRecipe.missedIngredients ||
            []
          ).map((ing: any, i: number) => (
            <View key={i} style={styles.ingredientRow}>
              <View style={styles.iconCircle}>
                {ing.image ? (
                  <Image
                    source={{
                      uri: `https://spoonacular.com/cdn/ingredients_100x100/${ing.image}`,
                    }}
                    style={styles.ingredientIcon}
                  />
                ) : (
                  <Ionicons name="restaurant-outline" size={35} color="#555" />
                )}
              </View>
              <Text style={[styles.ingText, { fontFamily: "Caveat" }]}>
                {ing.name || ing}
              </Text>
              <View style={styles.dashLine} />
            </View>
          ))}
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.welcomeWidget}>
        <Text style={styles.welcomeText}>WELCOME TO THE</Text>
        <Text style={styles.welcomeText}>GROCERY LIST</Text>
        <Text style={styles.welcomeText}>GENERATOR</Text>
      </View>

      <View style={styles.searchSection}>
        <View style={styles.inputWrapper}>
          <Ionicons name="search" size={20} color="#888" />
          <TextInput
            style={[styles.input, { fontFamily: "Caveat" }]}
            placeholder="search recipes (e.g. vegan crab cakes)"
            placeholderTextColor="#999"
            value={search}
            onChangeText={setSearch}
            onSubmitEditing={handleSearch}
          />
          <TouchableOpacity onPress={() => setShowFilters(!showFilters)}>
            <Text style={styles.filterToggle}>
              {showFilters ? "close" : "filter"}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {showFilters && (
        <View style={styles.filterMenu}>
          <Text style={styles.filterHeader}>filter by cuisine</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {[
              "Thai",
              "Chinese",
              "Japanese",
              "Italian",
              "Mexican",
              "Indian",
            ].map((c) => (
              <TouchableOpacity
                key={c}
                onPress={() => setCuisine((prev) => (prev === c ? "" : c))}
              >
                <Text
                  style={[styles.cuisineTag, cuisine === c && styles.activeTag]}
                >
                  {c}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <Text style={[styles.filterHeader, { marginTop: 10 }]}>
            filter by diet
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {["Vegan", "Keto", "Vegetarian", "Paleo"].map((d) => (
              <TouchableOpacity
                key={d}
                onPress={() => setDiet((prev) => (prev === d ? "" : d))}
              >
                <Text
                  style={[styles.cuisineTag, diet === d && styles.activeTag]}
                >
                  {d}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <Text style={[styles.filterHeader, { marginTop: 10 }]}>
            filter by allergy
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {["Dairy", "Egg", "Gluten", "Peanut", "Seafood"].map((a) => (
              <TouchableOpacity
                key={a}
                onPress={() => setAllergy((prev) => (prev === a ? "" : a))}
              >
                <Text
                  style={[styles.cuisineTag, allergy === a && styles.activeTag]}
                >
                  {a}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}

      <View style={styles.resultsContainer}>
        {loading ? (
          <ActivityIndicator
            size="large"
            color="#E67E22"
            style={{ marginTop: 20 }}
          />
        ) : (
          <FlashList
            data={recipes}
            estimatedItemSize={185}
            keyExtractor={(item, index) => `${item.id}-${index}`}
            renderItem={({ item }) => (
              <RecipeCard
                id={item.id}
                title={item.title}
                image={item.image}
                usedIngredientCount={item.usedIngredientCount}
                onPress={() => setSelectedRecipe(item)}
              />
            )}
            contentContainerStyle={styles.listContent}
            ListEmptyComponent={
              !loading ? (
                <Text style={styles.emptyText}>No recipes found</Text>
              ) : null
            }
            ListFooterComponent={
              recipes.length > 0 ? (
                <View style={styles.loadMoreContainer}>
                  {loadingMore ? (
                    <ActivityIndicator size="small" color="#E67E22" />
                  ) : (
                    <TouchableOpacity
                      style={styles.loadMoreButton}
                      onPress={handleLoadMore}
                    >
                      <Text
                        style={[
                          styles.loadMoreText,
                          { fontFamily: "Caveat-Bold" },
                        ]}
                      >
                        Load More Recipes
                      </Text>
                      <Ionicons name="chevron-down" size={20} color="#E67E22" />
                    </TouchableOpacity>
                  )}
                </View>
              ) : null
            }
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FFFDE1", paddingTop: 60 },
  welcomeWidget: {
    backgroundColor: "#D9D9D9",
    marginHorizontal: 30,
    padding: 20,
    borderRadius: 15,
    marginBottom: 20,
    alignItems: "center",
  },
  welcomeText: {
    fontFamily: "BungeeOutline",
    fontSize: 22,
    color: "#555",
    textAlign: "center",
  },
  searchSection: { alignItems: "center", marginBottom: 10 },
  inputWrapper: {
    flexDirection: "row",
    backgroundColor: "white",
    width: "85%",
    paddingHorizontal: 15,
    height: 45,
    alignItems: "center",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#eee",
  },
  input: { flex: 1, fontSize: 18, marginLeft: 10, color: "#333" },
  filterToggle: {
    fontFamily: "Caveat",
    color: "#E67E22",
    marginLeft: 10,
    fontSize: 18,
  },
  filterMenu: {
    backgroundColor: "white",
    marginHorizontal: 30,
    padding: 15,
    borderRadius: 10,
    elevation: 5,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 5,
    marginBottom: 10,
  },
  filterHeader: { fontFamily: "Caveat", fontSize: 18, marginBottom: 5 },
  line: { height: 1, backgroundColor: "#eee", marginBottom: 10 },
  cuisineTag: {
    padding: 8,
    fontFamily: "Caveat",
    fontSize: 18,
    marginRight: 10,
    color: "#555",
  },
  activeTag: { color: "#E67E22", fontWeight: "bold" },
  resultsContainer: { flex: 1, marginTop: 10 },
  listContent: { paddingTop: 10, paddingBottom: 20 },
  loadMoreContainer: {
    paddingVertical: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  loadMoreButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "white",
    paddingHorizontal: 25,
    paddingVertical: 12,
    borderRadius: 25,
    borderWidth: 2,
    borderColor: "#E67E22",
    elevation: 3,
  },
  loadMoreText: { fontSize: 20, color: "#E67E22", marginRight: 8 },
  backBtn: { marginLeft: 20, marginBottom: 10 },
  recipeTitle: {
    fontSize: 32,
    color: "#E67E22",
    textAlign: "center",
    marginBottom: 30,
    paddingHorizontal: 20,
  },
  groceryPaper: { paddingHorizontal: 40, paddingBottom: 60, paddingTop: 20 },
  ingredientRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 45,
  },
  iconCircle: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: "#fff",
    justifyContent: "center",
    alignItems: "center",
    elevation: 3,
  },
  ingredientIcon: { width: 45, height: 45 },
  ingText: {
    fontSize: 28,
    marginLeft: 20,
    marginRight: 15,
    color: "#2C3E50",
    flex: 1,
  },
  dashLine: {
    flex: 1,
    height: 1,
    borderStyle: "dashed",
    borderWidth: 1.5,
    borderColor: "#ccc",
    marginTop: 20,
  },
  emptyText: {
    textAlign: "center",
    fontFamily: "Caveat",
    fontSize: 20,
    marginTop: 20,
    color: "#888",
  },
});
