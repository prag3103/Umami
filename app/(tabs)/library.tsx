import RecipeCard from "@/components/RecipeCard";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useIsFocused } from "@react-navigation/native";
import { FlashList } from "@shopify/flash-list";
import React, { useEffect, useState } from "react";
import {
    Alert,
    Image,
    Modal,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";

interface MealPlan {
  id: string;
  title: string;
  notes: string;
  week: any;
  userRequest: string;
  generatedAt: string;
  params: {
    timeFrame: "day" | "week";
    targetCalories?: number;
    diet?: string;
    exclude?: string;
  };
}

const MEAL_PLANS_STORAGE_KEY = "umami_meal_plans";

export default function RecipeLibrary() {
  const [savedRecipes, setSavedRecipes] = useState<any[]>([]);
  const [filteredRecipes, setFilteredRecipes] = useState<any[]>([]);
  const [activeCuisine, setActiveCuisine] = useState("All");
  const [activeDiet, setActiveDiet] = useState("All");
  const [activeTab, setActiveTab] = useState<"recipes" | "mealplans">(
    "recipes",
  );
  const [savedMealPlans, setSavedMealPlans] = useState<MealPlan[]>([]);
  const [selectedMealPlan, setSelectedMealPlan] = useState<MealPlan | null>(
    null,
  );
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editingTitle, setEditingTitle] = useState("");
  const [editingNotes, setEditingNotes] = useState("");
  const isFocused = useIsFocused();

  const loadLibrary = async () => {
    // Load recipes
    const recipeData = await AsyncStorage.getItem("umami_library");
    if (recipeData) {
      const parsed = JSON.parse(recipeData);
      const sorted = [...parsed].reverse();
      setSavedRecipes(sorted);
      setFilteredRecipes(sorted);
    }

    // Load meal plans
    const mealPlanData = await AsyncStorage.getItem(MEAL_PLANS_STORAGE_KEY);
    if (mealPlanData) {
      const parsed = JSON.parse(mealPlanData);
      setSavedMealPlans(parsed);
    }
  };

  useEffect(() => {
    if (isFocused) loadLibrary();
  }, [isFocused]);

  // Combined Filter logic for recipes
  useEffect(() => {
    let filtered = [...savedRecipes];

    if (activeCuisine !== "All") {
      filtered = filtered.filter(
        (r) => r.cuisine?.toLowerCase() === activeCuisine.toLowerCase(),
      );
    }

    if (activeDiet !== "All") {
      filtered = filtered.filter(
        (r) =>
          r.diets?.some(
            (d: string) => d.toLowerCase() === activeDiet.toLowerCase(),
          ) || r.diet === activeDiet,
      );
    }

    setFilteredRecipes(filtered);
  }, [activeCuisine, activeDiet, savedRecipes]);

  const handleDeleteMealPlan = async (planId: string) => {
    Alert.alert(
      "Delete Meal Plan",
      "Are you sure you want to delete this meal plan?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            const updatedPlans = savedMealPlans.filter(
              (plan) => plan.id !== planId,
            );
            setSavedMealPlans(updatedPlans);
            await AsyncStorage.setItem(
              MEAL_PLANS_STORAGE_KEY,
              JSON.stringify(updatedPlans),
            );
            setSelectedMealPlan(null);
          },
        },
      ],
    );
  };

  const handleEditMealPlan = () => {
    if (selectedMealPlan) {
      setEditingTitle(selectedMealPlan.title);
      setEditingNotes(selectedMealPlan.notes || "");
      setEditModalVisible(true);
    }
  };

  const handleSaveEdit = async () => {
    if (!selectedMealPlan) return;

    const updatedPlan = {
      ...selectedMealPlan,
      title: editingTitle.trim() || selectedMealPlan.title,
      notes: editingNotes.trim(),
    };

    const updatedPlans = savedMealPlans.map((plan) =>
      plan.id === selectedMealPlan.id ? updatedPlan : plan,
    );

    setSavedMealPlans(updatedPlans);
    setSelectedMealPlan(updatedPlan);
    await AsyncStorage.setItem(
      MEAL_PLANS_STORAGE_KEY,
      JSON.stringify(updatedPlans),
    );

    setEditModalVisible(false);
  };

  const renderMealPlanDetail = () => {
    if (!selectedMealPlan) return null;

    const days = Object.entries(selectedMealPlan.week);

    return (
      <View style={styles.container}>
        {/* Back Button */}
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => setSelectedMealPlan(null)}
        >
          <Ionicons name="arrow-back" size={28} color="#E67E22" />
          <Text style={[styles.backText, { fontFamily: "Caveat-Bold" }]}>
            Back to Library
          </Text>
        </TouchableOpacity>

        <ScrollView contentContainerStyle={styles.detailScrollContent}>
          {/* Header with Edit Button */}
          <View style={styles.detailHeader}>
            <View style={styles.detailHeaderTop}>
              <View style={styles.detailTitleContainer}>
                <Text
                  style={[styles.detailTitle, { fontFamily: "Caveat-Bold" }]}
                >
                  {selectedMealPlan.title}
                </Text>
                <TouchableOpacity
                  style={styles.editIconButton}
                  onPress={handleEditMealPlan}
                >
                  <Ionicons name="create-outline" size={24} color="#E67E22" />
                </TouchableOpacity>
              </View>
            </View>

            <Text style={[styles.detailDate, { fontFamily: "Caveat" }]}>
              Created{" "}
              {new Date(selectedMealPlan.generatedAt).toLocaleDateString(
                "en-US",
                {
                  month: "long",
                  day: "numeric",
                  year: "numeric",
                },
              )}
            </Text>

            {selectedMealPlan.params.diet && (
              <View style={styles.dietBadge}>
                <Text style={[styles.dietBadgeText, { fontFamily: "Caveat" }]}>
                  🥗{" "}
                  {selectedMealPlan.params.diet.charAt(0).toUpperCase() +
                    selectedMealPlan.params.diet.slice(1)}{" "}
                  Diet
                </Text>
              </View>
            )}

            {selectedMealPlan.params.exclude && (
              <View style={styles.excludeBadge}>
                <Text
                  style={[styles.excludeBadgeText, { fontFamily: "Caveat" }]}
                >
                  🚫 No {selectedMealPlan.params.exclude}
                </Text>
              </View>
            )}

            {selectedMealPlan.notes && (
              <View style={styles.notesContainer}>
                <Text
                  style={[styles.notesLabel, { fontFamily: "Caveat-Bold" }]}
                >
                  📝 Notes:
                </Text>
                <Text style={[styles.notesText, { fontFamily: "Caveat" }]}>
                  {selectedMealPlan.notes}
                </Text>
              </View>
            )}
          </View>

          {/* Stats */}
          <View style={styles.statsContainer}>
            <View style={styles.statBox}>
              <Text style={[styles.statNumber, { fontFamily: "Caveat-Bold" }]}>
                {days.length}
              </Text>
              <Text style={[styles.statLabel, { fontFamily: "Caveat" }]}>
                Days
              </Text>
            </View>
            <View style={styles.statBox}>
              <Text style={[styles.statNumber, { fontFamily: "Caveat-Bold" }]}>
                {days.reduce(
                  (acc: number, [, dayData]: [string, any]) =>
                    acc + (dayData.meals?.length || 0),
                  0,
                )}
              </Text>
              <Text style={[styles.statLabel, { fontFamily: "Caveat" }]}>
                Recipes
              </Text>
            </View>
            {selectedMealPlan.params.targetCalories && (
              <View style={styles.statBox}>
                <Text
                  style={[styles.statNumber, { fontFamily: "Caveat-Bold" }]}
                >
                  {selectedMealPlan.params.targetCalories}
                </Text>
                <Text style={[styles.statLabel, { fontFamily: "Caveat" }]}>
                  Cal/Day
                </Text>
              </View>
            )}
          </View>

          {/* Days and Meals */}
          {days.map(([dayName, dayData]: [string, any], dayIndex) => (
            <View key={dayIndex} style={styles.dayCard}>
              <Text
                style={[styles.dayCardHeader, { fontFamily: "Caveat-Bold" }]}
              >
                📅 {dayName.charAt(0).toUpperCase() + dayName.slice(1)}
              </Text>

              {dayData.meals && dayData.meals.length > 0 ? (
                dayData.meals.map((meal: any, mealIndex: number) => (
                  <View key={mealIndex} style={styles.mealDetailItem}>
                    <View style={styles.mealImageContainer}>
                      {meal.image ? (
                        <Image
                          source={{ uri: meal.image }}
                          style={styles.mealImage}
                        />
                      ) : (
                        <View style={styles.mealImagePlaceholder}>
                          <Ionicons
                            name="restaurant"
                            size={30}
                            color="#E67E22"
                          />
                        </View>
                      )}
                    </View>

                    <View style={styles.mealDetailContent}>
                      <View style={styles.mealTypeTag}>
                        <Text
                          style={[
                            styles.mealTypeText,
                            { fontFamily: "Caveat" },
                          ]}
                        >
                          {meal.mealType === "breakfast"
                            ? "🍳 Breakfast"
                            : meal.mealType === "lunch"
                              ? "🥗 Lunch"
                              : "🍽️ Dinner"}
                        </Text>
                      </View>
                      <Text
                        style={[
                          styles.mealDetailTitle,
                          { fontFamily: "Caveat-Bold" },
                        ]}
                        numberOfLines={2}
                      >
                        {meal.title}
                      </Text>
                      <View style={styles.mealMetaRow}>
                        {meal.readyInMinutes && (
                          <Text
                            style={[
                              styles.mealMetaText,
                              { fontFamily: "Caveat" },
                            ]}
                          >
                            ⏱️ {meal.readyInMinutes} min
                          </Text>
                        )}
                        {meal.servings && (
                          <Text
                            style={[
                              styles.mealMetaText,
                              { fontFamily: "Caveat" },
                            ]}
                          >
                            🍴 {meal.servings} servings
                          </Text>
                        )}
                      </View>
                    </View>

                    <TouchableOpacity style={styles.viewRecipeButton}>
                      <Ionicons
                        name="chevron-forward"
                        size={20}
                        color="#E67E22"
                      />
                    </TouchableOpacity>
                  </View>
                ))
              ) : (
                <Text style={[styles.noMealsText, { fontFamily: "Caveat" }]}>
                  No meals planned for this day
                </Text>
              )}
            </View>
          ))}

          {/* Action Buttons */}
          <View style={styles.actionButtonsRow}>
            <TouchableOpacity
              style={styles.editPlanButton}
              onPress={handleEditMealPlan}
            >
              <Ionicons name="create-outline" size={20} color="#E67E22" />
              <Text
                style={[styles.editPlanText, { fontFamily: "Caveat-Bold" }]}
              >
                Edit Title & Notes
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.deletePlanButton}
              onPress={() => handleDeleteMealPlan(selectedMealPlan.id)}
            >
              <Ionicons name="trash-outline" size={20} color="#E74C3C" />
              <Text
                style={[styles.deletePlanText, { fontFamily: "Caveat-Bold" }]}
              >
                Delete Plan
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>

        {/* Edit Modal */}
        <Modal
          visible={editModalVisible}
          animationType="slide"
          transparent={true}
          onRequestClose={() => setEditModalVisible(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text
                  style={[styles.modalTitle, { fontFamily: "Caveat-Bold" }]}
                >
                  Edit Meal Plan
                </Text>
                <TouchableOpacity onPress={() => setEditModalVisible(false)}>
                  <Ionicons name="close" size={28} color="#666" />
                </TouchableOpacity>
              </View>

              <Text style={[styles.inputLabel, { fontFamily: "Caveat-Bold" }]}>
                Title
              </Text>
              <TextInput
                style={[styles.titleInput, { fontFamily: "Caveat" }]}
                value={editingTitle}
                onChangeText={setEditingTitle}
                placeholder="Enter meal plan title"
                placeholderTextColor="#999"
                maxLength={50}
              />

              <Text
                style={[
                  styles.inputLabel,
                  { fontFamily: "Caveat-Bold", marginTop: 20 },
                ]}
              >
                Notes (Optional)
              </Text>
              <TextInput
                style={[styles.notesInput, { fontFamily: "Caveat" }]}
                value={editingNotes}
                onChangeText={setEditingNotes}
                placeholder="Add notes about this meal plan..."
                placeholderTextColor="#999"
                multiline
                maxLength={200}
                numberOfLines={4}
                textAlignVertical="top"
              />

              <View style={styles.modalButtons}>
                <TouchableOpacity
                  style={styles.cancelButton}
                  onPress={() => setEditModalVisible(false)}
                >
                  <Text
                    style={[
                      styles.cancelButtonText,
                      { fontFamily: "Caveat-Bold" },
                    ]}
                  >
                    Cancel
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.saveEditButton}
                  onPress={handleSaveEdit}
                >
                  <Text
                    style={[
                      styles.saveEditButtonText,
                      { fontFamily: "Caveat-Bold" },
                    ]}
                  >
                    Save Changes
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </View>
    );
  };

  if (selectedMealPlan) {
    return renderMealPlanDetail();
  }

  return (
    <View style={styles.container}>
      <View style={styles.welcomeWidget}>
        <Text style={styles.welcomeText}>WELCOME TO THE</Text>
        <Text style={styles.welcomeText}>RECIPE</Text>
        <Text style={styles.welcomeText}>LIBRARY</Text>
      </View>

      {/* Tab Selector */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[
            styles.tab,
            activeTab === "recipes" && styles.activeTabButton,
          ]}
          onPress={() => setActiveTab("recipes")}
        >
          <Text
            style={[
              styles.tabText,
              { fontFamily: "Caveat-Bold" },
              activeTab === "recipes" && styles.activeTabText,
            ]}
          >
            🍽️ Recipes ({savedRecipes.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.tab,
            activeTab === "mealplans" && styles.activeTabButton,
          ]}
          onPress={() => setActiveTab("mealplans")}
        >
          <Text
            style={[
              styles.tabText,
              { fontFamily: "Caveat-Bold" },
              activeTab === "mealplans" && styles.activeTabText,
            ]}
          >
            📅 Meal Plans ({savedMealPlans.length})
          </Text>
        </TouchableOpacity>
      </View>

      {/* Recipes Tab */}
      {activeTab === "recipes" && (
        <>
          <View style={styles.filterSection}>
            <Text style={[styles.filterLabel, { fontFamily: "Caveat" }]}>
              filter by cuisine:
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.cuisineScroll}
            >
              {[
                "All",
                "Thai",
                "Chinese",
                "Japanese",
                "Italian",
                "Mexican",
                "Indian",
              ].map((c) => (
                <TouchableOpacity
                  key={c}
                  onPress={() => setActiveCuisine(c)}
                  style={styles.filterBtn}
                >
                  <Text
                    style={[
                      styles.cuisineTag,
                      { fontFamily: "Caveat" },
                      activeCuisine === c && styles.activeTag,
                    ]}
                  >
                    {c}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text
              style={[
                styles.filterLabel,
                { fontFamily: "Caveat", marginTop: 10 },
              ]}
            >
              filter by diet:
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.cuisineScroll}
            >
              {["All", "Vegan", "Keto", "Vegetarian", "Paleo"].map((d) => (
                <TouchableOpacity
                  key={d}
                  onPress={() => setActiveDiet(d)}
                  style={styles.filterBtn}
                >
                  <Text
                    style={[
                      styles.cuisineTag,
                      { fontFamily: "Caveat" },
                      activeDiet === d && styles.activeTag,
                    ]}
                  >
                    {d}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          <View style={{ flex: 1 }}>
            <FlashList
              data={filteredRecipes}
              keyExtractor={(item: any) => item.id.toString()}
              estimatedItemSize={170}
              contentContainerStyle={{ paddingBottom: 20 }}
              renderItem={({ item }: any) => (
                <RecipeCard
                  id={item.id}
                  title={item.title}
                  image={item.image}
                  usedIngredientCount={item.usedIngredientCount}
                  isLibraryMode={true}
                />
              )}
              ListEmptyComponent={
                <Text style={[styles.emptyText, { fontFamily: "Caveat" }]}>
                  {activeCuisine === "All" && activeDiet === "All"
                    ? "You haven't saved any Recipes yet."
                    : `No recipes found matching these filters.`}
                </Text>
              }
            />
          </View>
        </>
      )}

      {/* Meal Plans Tab */}
      {activeTab === "mealplans" && (
        <View style={{ flex: 1 }}>
          <ScrollView
            contentContainerStyle={styles.mealPlansScrollContent}
            showsVerticalScrollIndicator={false}
          >
            {savedMealPlans.length === 0 ? (
              <View style={styles.emptyMealPlansContainer}>
                <Ionicons name="calendar-outline" size={80} color="#E0E0E0" />
                <Text style={[styles.emptyText, { fontFamily: "Caveat-Bold" }]}>
                  No Meal Plans Yet
                </Text>
                <Text
                  style={[
                    styles.emptySubtext,
                    { fontFamily: "Caveat", marginTop: 10 },
                  ]}
                >
                  Create your first meal plan using the AI planner on the Home
                  tab!
                </Text>
              </View>
            ) : (
              <>
                <Text
                  style={[styles.shelfTitle, { fontFamily: "Caveat-Bold" }]}
                >
                  📚 Meal Plans Shelf
                </Text>
                {savedMealPlans.map((plan, index) => {
                  const numberOfDays = Object.keys(plan.week).length;
                  const totalMeals = Object.values(plan.week).reduce(
                    (acc: number, day: any) => acc + (day.meals?.length || 0),
                    0,
                  );
                  const planDate = new Date(
                    plan.generatedAt,
                  ).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  });

                  return (
                    <TouchableOpacity
                      key={plan.id}
                      style={styles.mealPlanLibraryCard}
                      onPress={() => setSelectedMealPlan(plan)}
                      activeOpacity={0.7}
                    >
                      <View style={styles.mealPlanCardHeader}>
                        <View style={styles.mealPlanIconCircle}>
                          <Ionicons name="calendar" size={24} color="#E67E22" />
                        </View>
                        <View style={styles.mealPlanCardContent}>
                          <Text
                            style={[
                              styles.mealPlanCardTitle,
                              { fontFamily: "Caveat-Bold" },
                            ]}
                          >
                            {plan.title}
                          </Text>
                          <Text
                            style={[
                              styles.mealPlanCardDate,
                              { fontFamily: "Caveat" },
                            ]}
                          >
                            {planDate}
                          </Text>
                        </View>
                        <Ionicons
                          name="chevron-forward"
                          size={24}
                          color="#E67E22"
                        />
                      </View>

                      <View style={styles.mealPlanCardStats}>
                        <View style={styles.statBadge}>
                          <Ionicons
                            name="calendar-outline"
                            size={16}
                            color="#666"
                          />
                          <Text
                            style={[
                              styles.statBadgeText,
                              { fontFamily: "Caveat" },
                            ]}
                          >
                            {numberOfDays} {numberOfDays > 1 ? "days" : "day"}
                          </Text>
                        </View>
                        <View style={styles.statBadge}>
                          <Ionicons
                            name="restaurant-outline"
                            size={16}
                            color="#666"
                          />
                          <Text
                            style={[
                              styles.statBadgeText,
                              { fontFamily: "Caveat" },
                            ]}
                          >
                            {totalMeals} recipes
                          </Text>
                        </View>
                        {plan.params.targetCalories && (
                          <View style={styles.statBadge}>
                            <Ionicons
                              name="flame-outline"
                              size={16}
                              color="#666"
                            />
                            <Text
                              style={[
                                styles.statBadgeText,
                                { fontFamily: "Caveat" },
                              ]}
                            >
                              {plan.params.targetCalories} cal
                            </Text>
                          </View>
                        )}
                      </View>

                      {plan.notes && (
                        <View style={styles.previewNotesContainer}>
                          <Ionicons
                            name="document-text-outline"
                            size={14}
                            color="#888"
                          />
                          <Text
                            style={[
                              styles.previewNotesText,
                              { fontFamily: "Caveat" },
                            ]}
                            numberOfLines={1}
                          >
                            {plan.notes}
                          </Text>
                        </View>
                      )}
                    </TouchableOpacity>
                  );
                })}
              </>
            )}
          </ScrollView>
        </View>
      )}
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
    marginBottom: 15,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#ccc",
  },
  welcomeText: {
    fontFamily: "BungeeOutline",
    fontSize: 24,
    color: "#555",
    lineHeight: 32,
    textAlign: "center",
  },
  tabContainer: {
    flexDirection: "row",
    marginHorizontal: 30,
    marginBottom: 15,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 4,
    elevation: 2,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 3,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: "center",
    borderRadius: 8,
  },
  activeTabButton: {
    backgroundColor: "#E67E22",
  },
  tabText: {
    fontSize: 18,
    color: "#888",
  },
  activeTabText: {
    color: "#FFFFFF",
  },
  filterSection: { paddingHorizontal: 30, marginBottom: 15 },
  filterLabel: { fontSize: 18, color: "#888", marginBottom: 5 },
  cuisineScroll: { flexDirection: "row" },
  filterBtn: { marginRight: 15 },
  cuisineTag: { fontSize: 20, color: "#555" },
  activeTag: {
    color: "#E67E22",
    fontWeight: "bold",
    textDecorationLine: "underline",
  },
  emptyText: {
    textAlign: "center",
    marginTop: 50,
    fontSize: 22,
    color: "#7F8C8D",
    paddingHorizontal: 40,
  },
  emptySubtext: {
    textAlign: "center",
    fontSize: 18,
    color: "#999",
    paddingHorizontal: 40,
  },
  mealPlansScrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  emptyMealPlansContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 80,
  },
  shelfTitle: {
    fontSize: 26,
    color: "#2C3E50",
    marginBottom: 15,
    paddingLeft: 5,
  },
  mealPlanLibraryCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 15,
    padding: 20,
    marginBottom: 15,
    elevation: 3,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 2 },
    borderWidth: 1,
    borderColor: "#F0F0F0",
  },
  mealPlanCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  mealPlanIconCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "#FFFDE1",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  mealPlanCardContent: {
    flex: 1,
  },
  mealPlanCardTitle: {
    fontSize: 22,
    color: "#2C3E50",
  },
  mealPlanCardDate: {
    fontSize: 16,
    color: "#999",
    marginTop: 2,
  },
  mealPlanCardStats: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 12,
  },
  statBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F8F9FA",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 5,
  },
  statBadgeText: {
    fontSize: 16,
    color: "#666",
  },
  previewNotesContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFF5E6",
    padding: 10,
    borderRadius: 8,
    gap: 8,
  },
  previewNotesText: {
    flex: 1,
    fontSize: 15,
    color: "#666",
    fontStyle: "italic",
  },
  // Detail View Styles
  backButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 10,
    gap: 8,
  },
  backText: {
    fontSize: 20,
    color: "#E67E22",
  },
  detailScrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  detailHeader: {
    backgroundColor: "#FFFFFF",
    borderRadius: 15,
    padding: 20,
    marginBottom: 20,
    elevation: 2,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 5,
  },
  detailHeaderTop: {
    marginBottom: 8,
  },
  detailTitleContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  detailTitle: {
    fontSize: 28,
    color: "#E67E22",
    flex: 1,
    marginRight: 10,
  },
  editIconButton: {
    padding: 5,
  },
  detailDate: {
    fontSize: 16,
    color: "#999",
    marginBottom: 10,
  },
  dietBadge: {
    alignSelf: "flex-start",
    backgroundColor: "#E8F5E9",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginBottom: 8,
  },
  dietBadgeText: {
    fontSize: 16,
    color: "#2E7D32",
  },
  excludeBadge: {
    alignSelf: "flex-start",
    backgroundColor: "#FFEBEE",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginBottom: 8,
  },
  excludeBadgeText: {
    fontSize: 16,
    color: "#C62828",
  },
  notesContainer: {
    backgroundColor: "#FFF5E6",
    padding: 12,
    borderRadius: 10,
    marginTop: 10,
    borderLeftWidth: 4,
    borderLeftColor: "#E67E22",
  },
  notesLabel: {
    fontSize: 18,
    color: "#E67E22",
    marginBottom: 5,
  },
  notesText: {
    fontSize: 17,
    color: "#666",
    lineHeight: 24,
  },
  statsContainer: {
    flexDirection: "row",
    justifyContent: "space-around",
    backgroundColor: "#FFFFFF",
    borderRadius: 15,
    padding: 20,
    marginBottom: 20,
    elevation: 2,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 5,
  },
  statBox: {
    alignItems: "center",
  },
  statNumber: {
    fontSize: 32,
    color: "#E67E22",
  },
  statLabel: {
    fontSize: 16,
    color: "#888",
    marginTop: 4,
  },
  dayCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 15,
    padding: 20,
    marginBottom: 15,
    elevation: 2,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 5,
  },
  dayCardHeader: {
    fontSize: 24,
    color: "#2C3E50",
    marginBottom: 15,
  },
  mealDetailItem: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 15,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#F0F0F0",
  },
  mealImageContainer: {
    width: 70,
    height: 70,
    marginRight: 12,
  },
  mealImage: {
    width: "100%",
    height: "100%",
    borderRadius: 10,
  },
  mealImagePlaceholder: {
    width: "100%",
    height: "100%",
    borderRadius: 10,
    backgroundColor: "#F8F9FA",
    justifyContent: "center",
    alignItems: "center",
  },
  mealDetailContent: {
    flex: 1,
  },
  mealTypeTag: {
    alignSelf: "flex-start",
    backgroundColor: "#FFFDE1",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 6,
  },
  mealTypeText: {
    fontSize: 14,
    color: "#E67E22",
  },
  mealDetailTitle: {
    fontSize: 18,
    color: "#2C3E50",
    marginBottom: 4,
  },
  mealMetaRow: {
    flexDirection: "row",
    gap: 12,
  },
  mealMetaText: {
    fontSize: 14,
    color: "#888",
  },
  viewRecipeButton: {
    padding: 8,
  },
  noMealsText: {
    fontSize: 16,
    color: "#999",
    fontStyle: "italic",
    textAlign: "center",
    paddingVertical: 10,
  },
  actionButtonsRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 10,
  },
  editPlanButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
    paddingVertical: 15,
    borderRadius: 12,
    gap: 8,
    borderWidth: 2,
    borderColor: "#E67E22",
  },
  editPlanText: {
    fontSize: 18,
    color: "#E67E22",
  },
  deletePlanButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
    paddingVertical: 15,
    borderRadius: 12,
    gap: 8,
    borderWidth: 2,
    borderColor: "#E74C3C",
  },
  deletePlanText: {
    fontSize: 18,
    color: "#E74C3C",
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalContent: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 25,
    width: "100%",
    maxWidth: 500,
    elevation: 5,
    shadowColor: "#000",
    shadowOpacity: 0.3,
    shadowRadius: 10,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 25,
  },
  modalTitle: {
    fontSize: 26,
    color: "#E67E22",
  },
  inputLabel: {
    fontSize: 18,
    color: "#666",
    marginBottom: 8,
  },
  titleInput: {
    backgroundColor: "#F8F9FA",
    borderRadius: 12,
    paddingHorizontal: 15,
    paddingVertical: 12,
    fontSize: 20,
    color: "#2C3E50",
    borderWidth: 1,
    borderColor: "#E0E0E0",
  },
  notesInput: {
    backgroundColor: "#F8F9FA",
    borderRadius: 12,
    paddingHorizontal: 15,
    paddingVertical: 12,
    fontSize: 18,
    color: "#2C3E50",
    borderWidth: 1,
    borderColor: "#E0E0E0",
    minHeight: 100,
  },
  modalButtons: {
    flexDirection: "row",
    gap: 10,
    marginTop: 25,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: "#F0F0F0",
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: "center",
  },
  cancelButtonText: {
    fontSize: 18,
    color: "#666",
  },
  saveEditButton: {
    flex: 1,
    backgroundColor: "#E67E22",
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: "center",
  },
  saveEditButtonText: {
    fontSize: 18,
    color: "#FFFFFF",
  },
});
