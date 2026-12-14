const products = [
    {
        id: "001", title: "15in Ceramic Christmas Tree",
        price: 39.99, rating: 4, image: "/15in_Ceramic_Christmas_Tree.jpg",
        category: "Christmas Decor",
        description: "A 15-inch ceramic tree for your mantel or holiday table."
    },
    {
        id: "002", title: "Christmas Greeting Cards",
        price: 26.99, rating: 5, image: "/Christmas_Greeting_Cards.jpg",
        category: "Cards",
        description: "Send handwritten holiday wishes to friends and family."
    },
    {
        id: "003", title: "Snowman Christmas Ornaments",
        price: 9.89, rating: 5, image: "/Snowman_Christmas_Ornaments.jpg",
        category: "Christmas Decor",
        description: "Bring a playful winter touch to your Christmas tree with snowman ornaments."
    },
    {
        id: "004", title: "Christmas Tree Ornament",
        price: 12.99, rating: 5, image: "/Christmas_Tree_Ornament.jpg",
        category: "Christmas Decor",
        description: "Add a festive accent to a branch or a wrapped gift."
    },
    {
        id: "005", title: "Custom Name Necklace",
        price: 24.99, rating: 3, image: "/Custom_Name_Necklace.jpg",
        category: "Jewelry",
        description: "A personalized necklace featuring a name of your choice."
    },
    {
        id: "006", title: "LG UltraWide 34U601 34 120Hz WQHD Curved Gaming Monitor FreeSync Premium",
        price: 339.99, rating: 5, image: "/TV.jpg",
        category: "Electronics",
        description: "A 34-inch curved UltraWide monitor with WQHD resolution, 120 Hz refresh rate and FreeSync Premium."
    }
];

export const money = value => "$" + value.toFixed(2);
export default products;
