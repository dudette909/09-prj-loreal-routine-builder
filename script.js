/* Get references to DOM elements */
const categoryFilter = document.getElementById("categoryFilter");
const productsContainer = document.getElementById("productsContainer");
const productDescription = document.getElementById("productDescription");
const selectedProductsList = document.getElementById("selectedProductsList");
const clearSelectedProductsButton = document.getElementById(
  "clearSelectedProducts",
);
const selectionStatus = document.getElementById("selectionStatus");
const chatForm = document.getElementById("chatForm");
const chatWindow = document.getElementById("chatWindow");
const userInput = document.getElementById("userInput");
const sendButton = document.getElementById("sendBtn");
const generateRoutineButton = document.getElementById("generateRoutine");
const selectedProductsStorageKey = "lorealRoutineSelectedProducts";
let displayedProducts = [];
let requestInProgress = false;

/* Restore previously selected products from local storage */
function loadSelectedProducts() {
  try {
    const savedProducts = localStorage.getItem(selectedProductsStorageKey);
    if (!savedProducts) {
      return [];
    }

    const products = JSON.parse(savedProducts);
    const hasValidProducts =
      Array.isArray(products) &&
      products.every(
        (product) =>
          product &&
          Number.isInteger(product.id) &&
          typeof product.name === "string" &&
          typeof product.brand === "string" &&
          typeof product.description === "string",
      );

    if (!hasValidProducts) {
      throw new Error("Saved product data is not valid.");
    }

    return products;
  } catch (error) {
    selectionStatus.textContent =
      "Saved selections could not be loaded. You can make new selections.";
    console.error("Could not load selected products from local storage.", error);
    return [];
  }
}

let selectedProducts = loadSelectedProducts();

/* Show initial placeholder until user selects a category */
productsContainer.innerHTML = `
  <div class="placeholder-message">
    Select a category to view products
  </div>
`;

/* Load product data from JSON file */
async function loadProducts() {
  const response = await fetch("products.json");
  const data = await response.json();
  return data.products;
}

/* Create HTML for displaying product cards */
function displayProducts(products) {
  displayedProducts = products;
  productsContainer.innerHTML = products
    .map((product) => {
      const isSelected = selectedProducts.some(
        (selectedProduct) => selectedProduct.id === product.id,
      );

      return `
    <div
      class="product-card${isSelected ? " selected" : ""}"
      data-product-id="${product.id}"
      role="button"
      tabindex="0"
      aria-label="${product.name}, ${product.brand}"
      aria-pressed="${isSelected}"
    >
      <img src="${product.image}" alt="${product.name}">
      <div class="product-info">
        <h3>${product.name}</h3>
        <p>${product.brand}</p>
      </div>
    </div>
  `;
    })
    .join("");
}

/* Show the activated product's description in its own section */
function displayProductDescription(product) {
  const heading = document.createElement("h3");
  heading.textContent = product.name;

  const brand = document.createElement("p");
  brand.className = "product-description-brand";
  brand.textContent = product.brand;

  const description = document.createElement("p");
  description.textContent = product.description;

  productDescription.replaceChildren(heading, brand, description);
}

/* Show the products the user has selected */
function displaySelectedProducts() {
  selectedProductsList.replaceChildren();

  selectedProducts.forEach((product) => {
    const item = document.createElement("div");
    item.className = "selected-product";

    const info = document.createElement("div");
    info.className = "selected-product-info";

    const name = document.createElement("strong");
    name.textContent = product.name;

    const brand = document.createElement("span");
    brand.textContent = product.brand;

    const removeButton = document.createElement("button");
    removeButton.className = "remove-product";
    removeButton.type = "button";
    removeButton.dataset.productId = product.id;
    removeButton.setAttribute(
      "aria-label",
      `Remove ${product.name} from selected products`,
    );
    removeButton.textContent = "Remove";

    info.append(name, brand);
    item.append(info, removeButton);
    selectedProductsList.appendChild(item);
  });

  clearSelectedProductsButton.disabled = selectedProducts.length === 0;
  generateRoutineButton.disabled =
    selectedProducts.length === 0 || requestInProgress;
}

/* Save the current selection so it is available after a page reload */
function saveSelectedProducts() {
  try {
    localStorage.setItem(
      selectedProductsStorageKey,
      JSON.stringify(selectedProducts),
    );
    selectionStatus.textContent = "";
    return true;
  } catch (error) {
    selectionStatus.textContent =
      "Selections could not be saved and may not be available after a reload.";
    console.error("Could not save selected products to local storage.", error);
    return false;
  }
}

/* Remove a product from the list and update its card if it is visible */
function removeSelectedProduct(productId) {
  selectedProducts = selectedProducts.filter(
    (product) => product.id !== productId,
  );
  displaySelectedProducts();
  saveSelectedProducts();

  const card = productsContainer.querySelector(
    `[data-product-id="${productId}"]`,
  );
  if (card) {
    card.classList.remove("selected");
    card.setAttribute("aria-pressed", "false");
  }
}

/* Let users select or unselect a product by activating its card */
function toggleProductSelection(card) {
  const productId = Number(card.dataset.productId);
  const product = displayedProducts.find(
    (displayedProduct) => displayedProduct.id === productId,
  );
  displayProductDescription(product);

  const selectedIndex = selectedProducts.findIndex(
    (selectedProduct) => selectedProduct.id === productId,
  );

  if (selectedIndex === -1) {
    selectedProducts.push(product);
  } else {
    selectedProducts.splice(selectedIndex, 1);
  }

  const isSelected = selectedIndex === -1;
  card.classList.toggle("selected", isSelected);
  card.setAttribute("aria-pressed", isSelected);
  displaySelectedProducts();
  saveSelectedProducts();
}

/* Show the saved selections as soon as the page loads */
displaySelectedProducts();

selectedProductsList.addEventListener("click", (event) => {
  const removeButton = event.target.closest(".remove-product");
  if (removeButton) {
    removeSelectedProduct(Number(removeButton.dataset.productId));
  }
});

clearSelectedProductsButton.addEventListener("click", () => {
  selectedProducts = [];
  displaySelectedProducts();

  productsContainer.querySelectorAll(".product-card").forEach((card) => {
    card.classList.remove("selected");
    card.setAttribute("aria-pressed", "false");
  });

  if (saveSelectedProducts()) {
    selectionStatus.textContent = "All selected products have been cleared.";
  }
});

productsContainer.addEventListener("click", (event) => {
  const card = event.target.closest(".product-card");
  if (card) {
    toggleProductSelection(card);
  }
});

productsContainer.addEventListener("keydown", (event) => {
  if (event.key === "Enter" || event.key === " ") {
    const card = event.target.closest(".product-card");
    if (card) {
      event.preventDefault();
      toggleProductSelection(card);
    }
  }
});

/* Filter and display products when category changes */
categoryFilter.addEventListener("change", async (e) => {
  const products = await loadProducts();
  const selectedCategory = e.target.value;

  /* filter() creates a new array containing only products 
     where the category matches what the user selected */
  const filteredProducts = products.filter(
    (product) => product.category === selectedCategory,
  );

  displayProducts(filteredProducts);
});

// initialize array to keep track of the convo history
let messages = [
  {
    role: "system",
    content:
      "You are a helpful L'Oréal beauty routine advisor. Use the user's selected products to suggest practical routines and answer follow-up questions. Do not invent product ingredients or claims, and do not answer any questions unrelated to the L'Oréal brand and products. Questions regarding topics like skincare, haircare, makeup, fragrance, and other related areas are allowed.",
  },
];

// the Cloudflare Worker URL
const workerUrl = "https://loreal-worker.tahimes4000.workers.dev/";

/* Add a message to the chat window without treating it as HTML */
function displayChatMessage(speaker, content, className) {
  const message = document.createElement("p");
  message.className = `chat-message ${className}`;
  message.textContent = `${speaker}: ${content}`;
  chatWindow.appendChild(message);
  chatWindow.scrollTop = chatWindow.scrollHeight;
}

/* Send a user request and selected-product context to the Cloudflare Worker */
async function sendMessageToAdvisor(userMessage, requestContent) {
  if (requestInProgress) {
    return false;
  }

  const productContext =
    selectedProducts.length > 0
      ? selectedProducts
          .map(
            (product) =>
              `${product.name} (${product.brand}): ${product.description}`,
          )
          .join("\n")
      : "No products are selected.";
  const messageContent = `${requestContent}\n\nSelected products:\n${productContext}`;

  messages.push({ role: "user", content: messageContent });
  displayChatMessage("You", userMessage, "user-message");
  requestInProgress = true;
  sendButton.disabled = true;
  userInput.disabled = true;
  displaySelectedProducts();

  try {
    const response = await fetch(workerUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages }),
    });

    if (!response.ok) {
      throw new Error(`The worker returned status ${response.status}.`);
    }

    const data = await response.json();
    const assistantReply = data?.choices?.[0]?.message?.content;
    if (typeof assistantReply !== "string" || !assistantReply.trim()) {
      throw new Error("The worker response did not include a reply.");
    }

    messages.push({ role: "assistant", content: assistantReply });
    displayChatMessage("Advisor", assistantReply, "assistant-message");
    return true;
  } catch (error) {
    messages.pop();
    const errorMessage =
      error instanceof Error ? error.message : "An unexpected error occurred.";
    displayChatMessage(
      "Error",
      `Unable to get a response. ${errorMessage}`,
      "error-message",
    );
    return false;
  } finally {
    requestInProgress = false;
    sendButton.disabled = false;
    userInput.disabled = false;
    displaySelectedProducts();
  }
}

/* Send follow-up questions from the chat form */
chatForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const userMessage = userInput.value.trim();
  if (!userMessage) {
    return;
  }

  const sent = await sendMessageToAdvisor(
    userMessage,
    `User message: ${userMessage}`,
  );
  if (sent) {
    userInput.value = "";
    userInput.focus();
  }
});

/* Generate a routine directly from the selected products */
generateRoutineButton.addEventListener("click", async () => {
  if (selectedProducts.length === 0) {
    selectionStatus.textContent = "Select at least one product to generate a routine.";
    return;
  }

  await sendMessageToAdvisor(
    "Create a routine using my selected products.",
    "Create a personalized routine using only the selected products. Organize them in a sensible order and explain when and how to use each one. Do not add products or make claims beyond the information provided.",
  );
});
