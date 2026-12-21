-- v6 (21. 12. 2026): nové iPhony skladem 2–4 ks u každé varianty (různě podle varianty). Použité kusy a příslušenství beze změny.
UPDATE variants SET stock = 2 + ((id * 7) % 3) WHERE product_id IN (SELECT id FROM products WHERE category = 'phone');
