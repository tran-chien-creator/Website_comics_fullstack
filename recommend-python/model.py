import tensorflow as tf
layers = tf.keras.layers
Model = tf.keras.Model


def build_ncf(num_users, num_items, embedding_size=32, hidden_layers=(128, 64, 32)):
    user_input = layers.Input(shape=(1,), name="user_input")
    item_input = layers.Input(shape=(1,), name="item_input")

    user_embedding = layers.Embedding(
        input_dim=num_users,
        output_dim=embedding_size,
        input_length=1,
        name="user_embedding",
    )(user_input)
    item_embedding = layers.Embedding(
        input_dim=num_items,
        output_dim=embedding_size,
        input_length=1,
        name="item_embedding",
    )(item_input)

    user_vec = layers.Flatten()(user_embedding)
    item_vec = layers.Flatten()(item_embedding)

    x = layers.Concatenate()([user_vec, item_vec])

    for units in hidden_layers:
        x = layers.Dense(units, activation="relu")(x)

    output = layers.Dense(1, activation="sigmoid")(x)

    model = Model(inputs=[user_input, item_input], outputs=output)

    # Cấu hình mô hình với hàm mất mát và tối ưu hóa
    model.compile(
        optimizer="adam",
        loss="binary_crossentropy",
    )
    return model
