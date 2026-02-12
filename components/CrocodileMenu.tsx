import { Colors } from "@/constants/Colors";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Animated,
  Dimensions,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

const { width } = Dimensions.get("window");

export default function CrocodileMenu() {
  const [isOpen, setIsOpen] = useState(false);
  const slideAnim = useState(new Animated.Value(width))[0];
  const router = useRouter();

  const toggleMenu = () => {
    const toValue = isOpen ? width : width * 0.3; // slide 30% from the right
    Animated.timing(slideAnim, {
      toValue,
      duration: 300,
      useNativeDriver: true,
    }).start();
    setIsOpen(!isOpen);
  };

  const navigateTo = (path: any) => {
    toggleMenu();
    router.push(path);
  };

  return (
    <>
      {/* Trigger Button */}
      <TouchableOpacity style={styles.trigger} onPress={toggleMenu}>
        <Ionicons name="menu-outline" size={32} color={Colors.light.text} />
      </TouchableOpacity>

      {/* Sliding Menu Overlay */}
      <Animated.View
        style={[
          styles.menuContainer,
          { transform: [{ translateX: slideAnim }] },
        ]}
      >
        <View style={styles.menuHeader}>
          <TouchableOpacity onPress={toggleMenu}>
            <Ionicons name="close" size={32} color={Colors.light.text} />
          </TouchableOpacity>
        </View>

        <View style={styles.links}>
          <MenuLink label="Home" onPress={() => navigateTo("/(tabs)")} />
          <MenuLink
            label="Pantry Magic"
            onPress={() => navigateTo("/(tabs)/pantry")}
          />
          <MenuLink
            label="Fridge Scan"
            onPress={() => navigateTo("/(tabs)/fridge")}
          />
          <MenuLink
            label="Recipe Library"
            onPress={() => navigateTo("/(tabs)/library")}
          />
          <MenuLink
            label="Grocery List"
            onPress={() => navigateTo("/(tabs)/grocery")}
          />
          <MenuLink label="About" onPress={() => navigateTo("/(tabs)/about")} />
        </View>
      </Animated.View>
    </>
  );
}

function MenuLink({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <TouchableOpacity style={styles.linkItem} onPress={onPress}>
      <Text style={styles.linkText}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  trigger: {
    position: "absolute",
    top: 50,
    right: 20,
    zIndex: 10,
  },
  menuContainer: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    width: width * 0.7,
    backgroundColor: "#FFFFFF",
    padding: 20,
    paddingTop: 50,
    zIndex: 20,
    borderLeftWidth: 1,
    borderLeftColor: Colors.light.tint,
  },
  menuHeader: {
    alignItems: "flex-end",
    marginBottom: 30,
  },
  links: {
    gap: 20,
  },
  linkItem: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#F0F0F0",
  },
  linkText: {
    fontSize: 18,
    color: Colors.light.text,
    fontWeight: "500",
  },
});
