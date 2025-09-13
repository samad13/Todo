import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";
import {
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

export default function Index() {
  const [todos, setTodos] = useState<TodoType[]>([]);
  const [newTodo, setNewTodo] = useState("");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editingTodo, setEditingTodo] = useState<TodoType | null>(null);
  const [editedTask, setEditedTask] = useState("");

  useEffect(() => {
    const loadTodos = async () => {
      try {
        const storedTodos = await AsyncStorage.getItem("todos");
        if (storedTodos) {
          setTodos(JSON.parse(storedTodos));
          // setOldTodos(JSON.parse(storedTodos));
        }
      } catch (error) {
        console.error("Error loading todos:", error);
      }
    };
    loadTodos();
  }, []);

  const addTodo = async () => {
    try {
      if (newTodo.trim().length === 0) return;
      const newTodoItem: TodoType = {
        id: Date.now(),
        task: newTodo,
        completed: false,
      };
      setTodos([...todos, newTodoItem]);
      // setOldTodos([...todos, newTodoItem]);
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
      // setOldTodos(updatedTodos);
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
      <Modal visible={editModalVisible} transparent animationType="slide">
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text>Edit Task</Text>
            <TextInput
              value={editedTask}
              onChangeText={setEditedTask}
              style={styles.modalInput}
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity onPress={() => setEditModalVisible(false)}>
                <Text style={{ color: "red" }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={saveEdit}>
                <Text style={{ color: "green" }}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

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
    // marginTop: 10,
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
    // paddingVertical: 10,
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
    minHeight: 50,
    justifyContent: "center",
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
    gap: 20,
    marginTop: 10,
  },
});
