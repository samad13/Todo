import { Ionicons } from "@expo/vector-icons";
import Checkbox from "expo-checkbox";

import { Alert, StyleSheet, Text, TouchableOpacity, View } from "react-native";

export type TodoType = {
  id: number;
  task: string;
  completed: boolean;
};

const ToDoItem = ({
  item,
  deleteTodo,
  handleDone,
  startEditing,
}: {
  item: TodoType;
  deleteTodo: (id: number) => void;
  handleDone: (id: number) => void;
  startEditing: (todo: TodoType) => void;
}) => {
  const confirmDelete = () => {
    Alert.alert(
      "Delete ToDo",
      `Are you sure you want to delete "${item.task}"?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => deleteTodo(item.id),
        },
      ]
    );
  };

  return (
    <View style={styles.todoContainer}>
      <View style={styles.todoInfoContainer}>
        <Checkbox
          value={item.completed}
          onValueChange={() => handleDone(item.id)}
          color={item.completed ? "black" : "#999"}
        />
        <TouchableOpacity onPress={() => startEditing(item)}>
          <Text
            style={[
              styles.todoText,
              item.completed && { textDecorationLine: "line-through" },
            ]}
          >
            {item.task}
          </Text>
        </TouchableOpacity>
      </View>
      <View style={styles.actionsContainer}>
        <TouchableOpacity
          onPress={() => {
            confirmDelete();
          }}
        >
          <Ionicons name="trash" size={24} color={"red"} />
        </TouchableOpacity>
      </View>
    </View>
  );
};
export default ToDoItem;

const styles = StyleSheet.create({
  todoContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    backgroundColor: "#fff",
    padding: 16,
    borderRadius: 10,
    marginBottom: 20,
  },

  todoInfoContainer: {
    flexDirection: "row",
    gap: 10,
    // alignItems: "center",
    flex: 1,
    alignItems: "flex-start",
    flexWrap: "wrap",
  },
  todoText: {
    fontSize: 16,
    color: "#333",
    flexWrap: "wrap",
  },
  actionsContainer: {
    flexDirection: "row",
    gap: 5,
    alignItems: "flex-start",
    marginLeft: 10,
  },
  check: {
    color: "#333",
  },
});
