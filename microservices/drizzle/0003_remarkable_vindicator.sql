PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_order_items` (
	`id` text PRIMARY KEY NOT NULL,
	`order_id` text NOT NULL,
	`product_id` text NOT NULL,
	`product_name_snapshot` text NOT NULL,
	`unit_price_cents` integer NOT NULL,
	`quantity` integer NOT NULL,
	FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "order_items_quantity_check" CHECK(typeof("__new_order_items"."quantity") = 'integer' AND "__new_order_items"."quantity" BETWEEN 1 AND 5),
	CONSTRAINT "order_items_price_check" CHECK("__new_order_items"."unit_price_cents" >= 0)
);
--> statement-breakpoint
INSERT INTO `__new_order_items`("id", "order_id", "product_id", "product_name_snapshot", "unit_price_cents", "quantity") SELECT "id", "order_id", "product_id", "product_name_snapshot", "unit_price_cents", "quantity" FROM `order_items`;--> statement-breakpoint
DROP TABLE `order_items`;--> statement-breakpoint
ALTER TABLE `__new_order_items` RENAME TO `order_items`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE UNIQUE INDEX `order_items_order_id_unique` ON `order_items` (`order_id`);