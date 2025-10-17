import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  ExpoSpeechRecognitionModule,
  useSpeechRecognitionEvent,
} from "expo-speech-recognition";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  FlatList,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import ToDoItem, { TodoType } from "../components/TodoItem";

function Index() {
  const [todos, setTodos] = useState<TodoType[]>([]);
  const [newTodo, setNewTodo] = useState("");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editingTodo, setEditingTodo] = useState<TodoType | null>(null);
  const [editedTask, setEditedTask] = useState("");

  const [isListening, setIsListening] = useState(false);
  const [recognizedText, setRecognizedText] = useState("");
  const pulseAnim = useState(new Animated.Value(1))[0];

  useSpeechRecognitionEvent("start", () => {
    console.log("Speech recognition started");
    setIsListening(true);
    setRecognizedText("");
    startPulseAnimation();
  });

  useSpeechRecognitionEvent("end", () => {
    console.log("Speech recognition ended");
    setIsListening(false);
    stopPulseAnimation();
  });

  useSpeechRecognitionEvent("result", (event) => {
    console.log("Speech result:", event);
    const transcription = event.results[0]?.transcript;
    if (transcription) {
      setRecognizedText(transcription);

      if (event.isFinal) {
        processVoiceInput(transcription);
      }
    }
  });

  useSpeechRecognitionEvent("error", (event) => {
    console.error("Speech recognition error:", event.error);
    setIsListening(false);
    stopPulseAnimation();
    Alert.alert("Error", `Speech recognition failed: ${event.error}`);
  });

  useEffect(() => {
    const loadTodos = async () => {
      try {
        const storedTodos = await AsyncStorage.getItem("todos");
        if (storedTodos) {
          setTodos(JSON.parse(storedTodos));
        }
      } catch (error) {
        console.error("Error loading todos:", error);
      }
    };
    loadTodos();
  }, []);

  const requestPermissions = async () => {
    try {
      const result =
        await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      return result.granted;
    } catch (error) {
      console.error("Error requesting permissions:", error);
      return false;
    }
  };

  const startPulseAnimation = () => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.3,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
      ])
    ).start();
  };

  const stopPulseAnimation = () => {
    Animated.timing(pulseAnim, {
      toValue: 1,
      duration: 200,
      useNativeDriver: true,
    }).start();
  };

  const toggleSpeechRecognition = async () => {
    try {
      if (isListening) {
        await ExpoSpeechRecognitionModule.stop();
      } else {
        const hasPermission = await requestPermissions();
        if (!hasPermission) {
          Alert.alert(
            "Permission Required",
            "Please grant microphone permission to use voice input."
          );
          return;
        }

        await ExpoSpeechRecognitionModule.start({
          lang: "en-US",
          interimResults: true,
          maxAlternatives: 1,
          continuous: false,
          requiresOnDeviceRecognition: false,
        });
      }
    } catch (error) {
      console.error("Error toggling speech recognition:", error);
      setIsListening(false);
      stopPulseAnimation();
      Alert.alert(
        "Error",
        "Failed to start speech recognition. Please try again."
      );
    }
  };

  const processVoiceInput = async (text: string) => {
    try {
      if (!text || text.trim().length === 0) return;

      const delimiters = /\s+and\s+|\s*,\s*|\s+also\s+|\s+then\s+/i;
      const tasks = text
        .split(delimiters)
        .map((task) => task.trim())
        .filter((task) => task.length > 0);

      const newTodos: TodoType[] = tasks.map((task, index) => ({
        id: Date.now() + index,
        task: capitalizeFirstLetter(task),
        completed: false,
      }));

      const updatedTodos = [...todos, ...newTodos];
      setTodos(updatedTodos);
      await AsyncStorage.setItem("todos", JSON.stringify(updatedTodos));

      if (tasks.length > 1) {
        Alert.alert("Success", `Added ${tasks.length} tasks successfully!`);
      } else if (tasks.length === 1) {
        Alert.alert("Success", "Task added successfully!");
      }

      setTimeout(() => setRecognizedText(""), 2000);
    } catch (error) {
      console.error("Error processing voice input:", error);
      Alert.alert("Error", "Failed to add tasks. Please try again.");
    }
  };

  const capitalizeFirstLetter = (str: string): string => {
    return str.charAt(0).toUpperCase() + str.slice(1);
  };

  const addTodo = async () => {
    try {
      if (newTodo.trim().length === 0) return;
      const newTodoItem: TodoType = {
        id: Date.now(),
        task: newTodo,
        completed: false,
      };
      setTodos([...todos, newTodoItem]);
      await AsyncStorage.setItem(
        "todos",
        JSON.stringify([...todos, newTodoItem])
      );
      setNewTodo("");
      Keyboard.dismiss();
    } catch (error) {
      console.error("Error saving todo:", error);
    }
  };

  const deleteTodo = async (id: number) => {
    try {
      const updatedTodos = todos.filter((todo) => todo.id !== id);
      setTodos(updatedTodos);
      await AsyncStorage.setItem("todos", JSON.stringify(updatedTodos));
    } catch (error) {
      console.error("Error deleting todo:", error);
    }
  };

  const handleDone = async (id: number) => {
    try {
      const updatedTodos = todos.map((todo) =>
        todo.id === id ? { ...todo, completed: !todo.completed } : todo
      );
      setTodos(updatedTodos);
      await AsyncStorage.setItem("todos", JSON.stringify(updatedTodos));
    } catch (error) {
      console.error("Error updating todo:", error);
    }
  };

  const startEditing = (todo: TodoType) => {
    setEditingTodo(todo);
    setEditedTask(todo.task);
    setEditModalVisible(true);
  };

  const onSearch = (text: string) => {
    setSearchQuery(text);
    if (text.trim() === "") {
      AsyncStorage.getItem("todos").then((storedTodos) => {
        if (storedTodos) {
          setTodos(JSON.parse(storedTodos));
        }
      });
    } else {
      const filteredTodos = todos.filter((todo) =>
        todo.task.toLowerCase().includes(text.toLowerCase())
      );
      setTodos(filteredTodos);
    }
  };

  const editTodo = async (id: number, newTask: string) => {
    try {
      const updatedTodos = todos.map((todo) =>
        todo.id === id ? { ...todo, task: newTask } : todo
      );
      setTodos(updatedTodos);
      await AsyncStorage.setItem("todos", JSON.stringify(updatedTodos));
    } catch (error) {
      console.error("Error editing todo:", error);
    }
  };

  const saveEdit = async () => {
    if (!editingTodo) return;
    await editTodo(editingTodo.id, editedTask);
    setEditModalVisible(false);
    setEditingTodo(null);
    setEditedTask("");
  };

  useEffect(() => {
    onSearch(searchQuery);
  }, [searchQuery]);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => {
            alert("Menu button pressed");
          }}
        >
          <Ionicons name="menu" size={24} color={"#333"} />
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => {
            alert("image button pressed");
          }}
        >
          <Image
            source={{
              uri: "https://cdn-icons-png.flaticon.com/512/1/1560.png",
            }}
            style={{ width: 40, height: 40, borderRadius: 20 }}
          />
        </TouchableOpacity>
      </View>

      <View style={styles.SearchBar}>
        <Ionicons name="search" size={24} color={"#333"} />
        <TextInput
          placeholder=" Search"
          value={searchQuery}
          onChangeText={(text) => onSearch(text)}
          style={styles.SearchInput}
          clearButtonMode="always"
        />
      </View>

      <FlatList
        data={[...todos].reverse()}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => (
          <ToDoItem
            item={item}
            deleteTodo={deleteTodo}
            handleDone={handleDone}
            startEditing={startEditing}
          />
        )}
      />

      <KeyboardAvoidingView
        style={styles.footer}
        behavior="padding"
        keyboardVerticalOffset={10}
      >
        <TextInput
          placeholder="Add new Todo..."
          value={newTodo}
          onChangeText={(text) => setNewTodo(text)}
          style={styles.newTodoInput}
          autoCorrect={false}
        />
        <TouchableOpacity style={styles.addButton} onPress={() => addTodo()}>
          <Ionicons name="add" size={34} color={"#fff"} />
        </TouchableOpacity>
      </KeyboardAvoidingView>

      <Animated.View
        style={[
          styles.fabContainer,
          { transform: [{ scale: isListening ? pulseAnim : 1 }] },
        ]}
      >
        <TouchableOpacity
          style={[styles.fab, isListening && styles.fabListening]}
          onPress={toggleSpeechRecognition}
        >
          {isListening ? (
            <View style={styles.waveContainer}>
              <Ionicons name="mic" size={28} color={"#fff"} />
            </View>
          ) : (
            <Ionicons name="mic" size={28} color={"#fff"} />
          )}
        </TouchableOpacity>
      </Animated.View>

      {isListening && (
        <View style={styles.listeningIndicator}>
          <ActivityIndicator size="small" color="#fff" />
          <Text style={styles.listeningText}>Listening... Speak now</Text>
          {recognizedText.length > 0 && (
            <Text style={styles.recognizedText}>"{recognizedText}"</Text>
          )}
        </View>
      )}

      <Modal visible={editModalVisible} transparent animationType="slide">
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Edit Task</Text>
            <TextInput
              value={editedTask}
              onChangeText={setEditedTask}
              style={styles.modalInput}
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => setEditModalVisible(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveButton} onPress={saveEdit}>
                <Text style={styles.saveButtonText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

export default Index;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 20,
    backgroundColor: "#f5f5f5",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  SearchBar: {
    flexDirection: "row",
    backgroundColor: "#fff",
    paddingHorizontal: 16,
    paddingVertical: Platform.OS === "ios" ? 16 : 8,
    alignItems: "center",
    borderRadius: 10,
    gap: 10,
    marginBottom: 20,
  },
  SearchInput: {
    flex: 1,
    fontSize: 16,
    color: "#333",
  },
  footer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  newTodoInput: {
    backgroundColor: "#fff",
    padding: 16,
    borderRadius: 10,
    fontSize: 16,
    color: "#333",
    flex: 1,
  },
  addButton: {
    backgroundColor: "#000",
    padding: 8,
    borderRadius: 10,
    marginLeft: 20,
  },
  modalContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  modalContent: {
    backgroundColor: "#fff",
    borderRadius: 10,
    padding: 20,
    elevation: 5,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
    width: "85%",
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 15,
  },
  modalInput: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 6,
    padding: 10,
    marginVertical: 10,
    minHeight: 60,
    textAlignVertical: "top",
    fontSize: 16,
    color: "#333",
  },
  modalButtons: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 15,
    marginTop: 15,
  },
  cancelButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 6,
    backgroundColor: "#f0f0f0",
  },
  cancelButtonText: {
    color: "#FF3B30",
    fontSize: 16,
    fontWeight: "600",
  },
  saveButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 6,
    backgroundColor: "#34C759",
  },
  saveButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  fabContainer: {
    position: "absolute",
    bottom: 100,
    right: 30,
    zIndex: 999,
  },
  fab: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#007AFF",
    justifyContent: "center",
    alignItems: "center",
    elevation: 8,
    shadowColor: "#000",
    shadowOpacity: 0.3,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 8,
  },
  fabListening: {
    backgroundColor: "#FF3B30",
  },
  waveContainer: {
    justifyContent: "center",
    alignItems: "center",
  },
  listeningIndicator: {
    position: "absolute",
    top: 100,
    alignSelf: "center",
    backgroundColor: "rgba(0, 0, 0, 0.85)",
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 20,
    flexDirection: "column",
    alignItems: "center",
    gap: 8,
    minWidth: 200,
  },
  listeningText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  recognizedText: {
    color: "#4CAF50",
    fontSize: 14,
    fontStyle: "italic",
    textAlign: "center",
    marginTop: 4,
    paddingHorizontal: 10,
  },
});
