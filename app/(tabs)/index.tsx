import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Keyboard,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import CrocodileMenu from "../../components/CrocodileMenu.tsx";
import GateOverlay from "../../components/GateOverlay.tsx";
import { Colors } from "../../constants/Colors.ts";
import { Fonts } from "../../constants/fonts.ts";
import { parseUserRequestToMealPlan } from "../../services/recipeApi";

interface ChatMessage {
  type: "user" | "ai" | "mealplan";
  text?: string;
  mealPlan?: MealPlan;
}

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

export default function HomeScreen() {
  const [showGate, setShowGate] = useState(false);
  const [userInput, setUserInput] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      type: "ai",
      text: "Hi! I'm your AI meal planner. Tell me what you'd like to cook this week and I'll create a perfect meal plan for you! 🍜\n\nBe as specific as you like:\n• Diet preferences (vegan, keto, paleo)\n• Allergies/exclusions (no dairy, nuts, gluten)\n• Meal types (dinners only, all meals)\n• Time constraints (under 30 min)\n• Calorie goals (low-cal, high-protein)",
    },
  ]);
  const [generatedMealPlan, setGeneratedMealPlan] = useState<MealPlan | null>(
    null
  );

  useEffect(() => {
    setShowGate(true);
  }, []);

  const handleQuickPrompt = (prompt: string) => {
    setUserInput(prompt);
  };

  const handleSendMessage = async () => {
    if (!userInput.trim()) return;

    const userMessage = userInput.trim();
    setUserInput("");
    Keyboard.dismiss();

    // Add user message to chat
    setChatMessages((prev) => [...prev, { type: "user", text: userMessage }]);
    setIsGenerating(true);

    try {
      // Call the AI meal plan generator with enhanced filtering
      const mealPlan = await parseUserRequestToMealPlan(userMessage);

      if (mealPlan) {
        // Generate a default title based on the request
        const defaultTitle = generateDefaultTitle(mealPlan, userMessage);

        // Add unique ID, title, and notes to meal plan
        const mealPlanWithMetadata = {
          ...mealPlan,
          id: Date.now().toString(),
          title: defaultTitle,
          notes: "",
        };

        // Add AI intro message
        const numberOfDays = Object.keys(mealPlan.week).length;
        const totalMeals = Object.values(mealPlan.week).reduce(
          (acc: number, day: any) => acc + (day.meals?.length || 0),
          0
        );

        const dietInfo = mealPlan.params.diet
          ? `\n🥗 ${
              mealPlan.params.diet.charAt(0).toUpperCase() +
              mealPlan.params.diet.slice(1)
            } diet`
          : "";
        const excludeInfo = mealPlan.params.exclude
          ? `\n🚫 Excludes: ${mealPlan.params.exclude}`
          : "";
        const calorieInfo = mealPlan.params.targetCalories
          ? `\n🔥 ~${mealPlan.params.targetCalories} calories/day`
          : "";

        const introText = `Perfect! I've created your ${
          mealPlan.params.timeFrame === "week" ? "weekly" : "daily"
        } meal plan! 🎉\n\n📅 ${numberOfDays} ${
          numberOfDays > 1 ? "days" : "day"
        }\n🍽️ ${totalMeals} delicious recipes${dietInfo}${excludeInfo}${calorieInfo}\n\nAll recipes match your requirements. Here's your complete meal plan:`;

        setChatMessages((prev) => [
          ...prev,
          {
            type: "ai",
            text: introText,
          },
          {
            type: "mealplan",
            mealPlan: mealPlanWithMetadata,
          },
        ]);

        // Store the generated meal plan temporarily
        setGeneratedMealPlan(mealPlanWithMetadata);
      } else {
        setChatMessages((prev) => [
          ...prev,
          {
            type: "ai",
            text: "I'm having trouble generating your meal plan right now. Could you try rephrasing your request?\n\nExamples:\n• 'Vegetarian dinners with no dairy for 7 days'\n• 'Keto meals under 30 minutes'\n• 'Gluten-free lunch ideas for the week'\n• 'High protein dinners, no shellfish'",
          },
        ]);
      }
    } catch (error) {
      console.error("Error generating meal plan:", error);
      setChatMessages((prev) => [
        ...prev,
        {
          type: "ai",
          text: "Oops! Something went wrong. Please try again in a moment. 🙏",
        },
      ]);
    } finally {
      setIsGenerating(false);
    }
  };

  const generateDefaultTitle = (mealPlan: MealPlan, userRequest: string) => {
    const { diet, timeFrame } = mealPlan.params;
    const numberOfDays = Object.keys(mealPlan.week).length;

    if (diet) {
      return `${diet.charAt(0).toUpperCase() + diet.slice(1)} ${
        timeFrame === "week" ? "Week" : "Day"
      } Plan`;
    }

    // Extract keywords from user request
    const lowerRequest = userRequest.toLowerCase();
    if (lowerRequest.includes("healthy")) return "Healthy Meal Plan";
    if (lowerRequest.includes("budget")) return "Budget-Friendly Plan";
    if (lowerRequest.includes("quick")) return "Quick Meals Plan";
    if (lowerRequest.includes("protein")) return "High-Protein Plan";

    return `${numberOfDays}-Day Meal Plan`;
  };

  const handleSaveMealPlan = async () => {
    if (!generatedMealPlan) {
      Alert.alert("No Plan", "Please generate a meal plan first!");
      return;
    }

    try {
      // Load existing meal plans
      const existingData = await AsyncStorage.getItem(MEAL_PLANS_STORAGE_KEY);
      const existingPlans = existingData ? JSON.parse(existingData) : [];

      // Save to AsyncStorage
      const updatedPlans = [generatedMealPlan, ...existingPlans];
      await AsyncStorage.setItem(
        MEAL_PLANS_STORAGE_KEY,
        JSON.stringify(updatedPlans)
      );

      // Add confirmation message
      setChatMessages((prev) => [
        ...prev,
        {
          type: "ai",
          text: "✅ Perfect! Your meal plan has been saved to the Library tab under 'Meal Plans'. You can view it, rename it, and add notes anytime! 📚✨",
        },
      ]);

      // Clear the temporary meal plan
      setGeneratedMealPlan(null);

      Alert.alert(
        "Saved!",
        "Your meal plan is now in the Library tab. Go check it out!",
        [{ text: "OK" }]
      );
    } catch (error) {
      console.error("Error saving meal plan:", error);
      Alert.alert("Error", "Failed to save meal plan. Please try again.");
    }
  };

  const handleDiscardMealPlan = () => {
    setGeneratedMealPlan(null);
    setChatMessages((prev) => [
      ...prev,
      {
        type: "ai",
        text: "No problem! Feel free to ask me to create a new meal plan anytime. What would you like to plan? 😊",
      },
    ]);
  };

  const renderMealPlanInChat = (mealPlan: MealPlan) => {
    const days = Object.entries(mealPlan.week);

    return (
      <View style={styles.mealPlanBubble}>
        {days.map(([dayName, dayData]: [string, any], dayIndex) => (
          <View key={dayIndex} style={styles.daySection}>
            <Text
              style={[styles.dayHeader, { fontFamily: Fonts.headingSemiBold }]}
            >
              {dayName.charAt(0).toUpperCase() + dayName.slice(1)}
            </Text>

            {dayData.meals && dayData.meals.length > 0 ? (
              dayData.meals.map((meal: any, mealIndex: number) => (
                <View key={mealIndex} style={styles.mealItem}>
                  <View style={styles.mealIconContainer}>
                    <Text style={styles.mealIcon}>
                      {meal.mealType === "breakfast"
                        ? "🍳"
                        : meal.mealType === "lunch"
                        ? "🥗"
                        : "🍽️"}
                    </Text>
                  </View>
                  <View style={styles.mealDetails}>
                    <Text
                      style={[styles.mealTitle, { fontFamily: Fonts.bold }]}
                      numberOfLines={2}
                    >
                      {meal.title}
                    </Text>
                    <Text
                      style={[styles.mealMeta, { fontFamily: Fonts.regular }]}
                    >
                      {meal.readyInMinutes
                        ? `⏱️ ${meal.readyInMinutes} min`
                        : ""}
                      {meal.servings ? ` • 🍴 ${meal.servings} servings` : ""}
                    </Text>
                  </View>
                </View>
              ))
            ) : (
              <Text style={[styles.noMeals, { fontFamily: Fonts.italic }]}>
                No meals for this day
              </Text>
            )}

            {dayIndex < days.length - 1 && <View style={styles.daySeparator} />}
          </View>
        ))}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {showGate && (
          <GateOverlay
            key="app-launch-gate"
            onAnimationComplete={() => setShowGate(false)}
          />
        )}

        <CrocodileMenu />

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          {/* Header with Logo */}
          <View style={styles.headerContainer}>
            <View style={styles.logoContainer}>
              <Text style={[styles.logoText, { fontFamily: Fonts.heading }]}>
                🍜 umami
              </Text>
            </View>
          </View>

          {/* AI Chatbot Section */}
          <View style={styles.chatbotContainer}>
            <Text style={[styles.chatbotTitle, { fontFamily: Fonts.heading }]}>
              YOUR AI MEAL PLANNER
            </Text>

            {/* Chat Messages */}
            <View style={styles.chatArea}>
              {chatMessages.map((message, index) => {
                if (message.type === "mealplan" && message.mealPlan) {
                  return (
                    <View key={index}>
                      {renderMealPlanInChat(message.mealPlan)}
                    </View>
                  );
                }

                return (
                  <View
                    key={index}
                    style={[
                      styles.messageBubble,
                      message.type === "user"
                        ? styles.userBubble
                        : styles.aiBubble,
                    ]}
                  >
                    {message.type === "ai" && (
                      <Text
                        style={[styles.aiLabel, { fontFamily: Fonts.bold }]}
                      >
                        🤖 AI Assistant
                      </Text>
                    )}
                    <Text
                      style={[
                        styles.messageText,
                        { fontFamily: Fonts.regular },
                        message.type === "user" && styles.userMessageText,
                      ]}
                    >
                      {message.text}
                    </Text>
                  </View>
                );
              })}

              {isGenerating && (
                <View style={styles.aiBubble}>
                  <Text style={[styles.aiLabel, { fontFamily: Fonts.bold }]}>
                    🤖 AI Assistant
                  </Text>
                  <View style={styles.loadingContainer}>
                    <ActivityIndicator size="small" color="#E67E22" />
                    <Text
                      style={[
                        styles.loadingText,
                        { fontFamily: Fonts.regular },
                      ]}
                    >
                      Carefully selecting the perfect recipes for you...
                    </Text>
                  </View>
                </View>
              )}

              {/* Save/Discard Buttons */}
              {generatedMealPlan && !isGenerating && (
                <View style={styles.actionButtonsContainer}>
                  <TouchableOpacity
                    style={styles.saveButton}
                    onPress={handleSaveMealPlan}
                  >
                    <Ionicons
                      name="checkmark-circle"
                      size={20}
                      color="#FFFFFF"
                    />
                    <Text
                      style={[
                        styles.saveButtonText,
                        { fontFamily: Fonts.bold },
                      ]}
                    >
                      Save to Library
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.discardButton}
                    onPress={handleDiscardMealPlan}
                  >
                    <Ionicons name="close-circle" size={20} color="#E67E22" />
                    <Text
                      style={[
                        styles.discardButtonText,
                        { fontFamily: Fonts.bold },
                      ]}
                    >
                      Create New
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>

            {/* Quick Prompts */}
            <View style={styles.quickPromptsContainer}>
              <Text
                style={[
                  styles.quickPromptsLabel,
                  { fontFamily: Fonts.regular },
                ]}
              >
                💡 Try these:
              </Text>
              <View style={styles.quickPromptsRow}>
                <TouchableOpacity
                  style={styles.quickPromptChip}
                  onPress={() =>
                    handleQuickPrompt(
                      "Healthy vegetarian dinners for this week"
                    )
                  }
                >
                  <Text
                    style={[
                      styles.quickPromptText,
                      { fontFamily: Fonts.regular },
                    ]}
                  >
                    🥗 Healthy Week
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.quickPromptChip}
                  onPress={() =>
                    handleQuickPrompt("Budget-friendly meals, no shellfish")
                  }
                >
                  <Text
                    style={[
                      styles.quickPromptText,
                      { fontFamily: Fonts.regular },
                    ]}
                  >
                    💰 Budget Meals
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={styles.quickPromptsRow}>
                <TouchableOpacity
                  style={styles.quickPromptChip}
                  onPress={() =>
                    handleQuickPrompt("Quick keto dinners under 30 minutes")
                  }
                >
                  <Text
                    style={[
                      styles.quickPromptText,
                      { fontFamily: Fonts.regular },
                    ]}
                  >
                    ⚡ Quick Keto
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.quickPromptChip}
                  onPress={() =>
                    handleQuickPrompt("High protein meals, gluten-free")
                  }
                >
                  <Text
                    style={[
                      styles.quickPromptText,
                      { fontFamily: Fonts.regular },
                    ]}
                  >
                    💪 High Protein
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Input Area */}
            <View style={styles.inputContainer}>
              <TextInput
                style={[styles.input, { fontFamily: Fonts.regular }]}
                placeholder="E.g. 'Vegan meals with no nuts for 5 days'"
                placeholderTextColor="#999"
                value={userInput}
                onChangeText={setUserInput}
                multiline
                maxLength={300}
              />
              <TouchableOpacity
                style={[
                  styles.sendButton,
                  !userInput.trim() && styles.sendButtonDisabled,
                ]}
                onPress={handleSendMessage}
                disabled={!userInput.trim() || isGenerating}
              >
                <Ionicons
                  name="send"
                  size={20}
                  color={userInput.trim() ? "#FFFFFF" : "#999"}
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* Info Box */}
          <View style={styles.infoBox}>
            <Ionicons name="information-circle" size={20} color="#E67E22" />
            <Text style={[styles.infoText, { fontFamily: Fonts.regular }]}>
              All saved meal plans can be found in the Library tab under "Meal
              Plans" 📚
            </Text>
          </View>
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
  scrollContent: {
    padding: 20,
    paddingTop: 60,
    paddingBottom: 40,
  },
  headerContainer: {
    marginBottom: 20,
  },
  logoContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  logoText: {
    fontSize: 36,
    color: "#E67E22",
    letterSpacing: 1,
  },
  chatbotContainer: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 20,
    marginBottom: 20,
    elevation: 3,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 2 },
  },
  chatbotTitle: {
    fontSize: 20,
    color: "#555",
    textAlign: "center",
    marginBottom: 20,
    letterSpacing: 1,
  },
  chatArea: {
    marginBottom: 20,
    minHeight: 150,
  },
  messageBubble: {
    borderRadius: 15,
    padding: 15,
    marginBottom: 12,
    maxWidth: "85%",
  },
  aiBubble: {
    backgroundColor: "#F8F9FA",
    alignSelf: "flex-start",
    borderBottomLeftRadius: 5,
  },
  userBubble: {
    backgroundColor: "#E67E22",
    alignSelf: "flex-end",
    borderBottomRightRadius: 5,
  },
  aiLabel: {
    fontSize: 12,
    color: "#888",
    marginBottom: 5,
  },
  messageText: {
    fontSize: 16,
    color: "#2C3E50",
    lineHeight: 24,
  },
  userMessageText: {
    color: "#FFFFFF",
  },
  loadingContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  loadingText: {
    fontSize: 16,
    color: "#888",
    flex: 1,
  },
  mealPlanBubble: {
    backgroundColor: "#FFFDE1",
    borderRadius: 15,
    padding: 15,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: "#E67E22",
  },
  daySection: {
    marginBottom: 15,
  },
  dayHeader: {
    fontSize: 20,
    color: "#E67E22",
    marginBottom: 10,
  },
  mealItem: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
    backgroundColor: "#FFFFFF",
    borderRadius: 10,
    padding: 10,
  },
  mealIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#F8F9FA",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
  },
  mealIcon: {
    fontSize: 20,
  },
  mealDetails: {
    flex: 1,
  },
  mealTitle: {
    fontSize: 16,
    color: "#2C3E50",
    marginBottom: 2,
  },
  mealMeta: {
    fontSize: 14,
    color: "#7F8C8D",
  },
  noMeals: {
    fontSize: 15,
    color: "#999",
  },
  daySeparator: {
    height: 1,
    backgroundColor: "#E0E0E0",
    marginTop: 10,
  },
  actionButtonsContainer: {
    flexDirection: "row",
    gap: 10,
    marginTop: 10,
  },
  saveButton: {
    flex: 1,
    backgroundColor: "#27AE60",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    paddingHorizontal: 15,
    borderRadius: 12,
    gap: 8,
    elevation: 2,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  saveButtonText: {
    fontSize: 16,
    color: "#FFFFFF",
  },
  discardButton: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    paddingHorizontal: 15,
    borderRadius: 12,
    gap: 8,
    borderWidth: 2,
    borderColor: "#E67E22",
  },
  discardButtonText: {
    fontSize: 16,
    color: "#E67E22",
  },
  quickPromptsContainer: {
    marginBottom: 20,
  },
  quickPromptsLabel: {
    fontSize: 15,
    color: "#666",
    marginBottom: 10,
  },
  quickPromptsRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 10,
  },
  quickPromptChip: {
    flex: 1,
    backgroundColor: "#FFFDE1",
    borderRadius: 20,
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderWidth: 1,
    borderColor: "#E67E22",
    alignItems: "center",
  },
  quickPromptText: {
    fontSize: 14,
    color: "#E67E22",
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 10,
  },
  input: {
    flex: 1,
    backgroundColor: "#F8F9FA",
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 12,
    fontSize: 16,
    color: "#2C3E50",
    maxHeight: 100,
    borderWidth: 1,
    borderColor: "#E0E0E0",
  },
  sendButton: {
    backgroundColor: "#E67E22",
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
    elevation: 2,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 2 },
  },
  sendButtonDisabled: {
    backgroundColor: "#E0E0E0",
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
    fontSize: 15,
    color: "#666",
  },
});
