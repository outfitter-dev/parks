"use client";

import { Badge } from "@outfitter/parks/components/badge";
import { Button } from "@outfitter/parks/components/button";
import {
  ButtonGroup,
  ButtonGroupText,
} from "@outfitter/parks/components/button-group";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@outfitter/parks/components/card";
import { Checkbox } from "@outfitter/parks/components/checkbox";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
  FieldTitle,
} from "@outfitter/parks/components/field";
import { Footnote } from "@outfitter/parks/components/footnote";
import { Input } from "@outfitter/parks/components/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@outfitter/parks/components/input-group";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemMeta,
  ItemTitle,
} from "@outfitter/parks/components/item";
import { Mark } from "@outfitter/parks/components/mark";
import {
  RadioGroup,
  RadioGroupItem,
} from "@outfitter/parks/components/radio-group";
import {
  SectionHeader,
  SectionHeaderAction,
  SectionHeaderTitle,
} from "@outfitter/parks/components/section-header";
import { Separator } from "@outfitter/parks/components/separator";
import { AddIcon } from "@solar-icons/react/linear/add";
import { BackpackIcon } from "@solar-icons/react/linear/backpack";
import { CardIcon } from "@solar-icons/react/linear/card";
import { FlashlightIcon } from "@solar-icons/react/linear/flashlight";
import { LockKeyholeIcon } from "@solar-icons/react/linear/lock-keyhole";
import { MapIcon } from "@solar-icons/react/linear/map";
import { MinusIcon } from "@solar-icons/react/linear/minus";
import { TagPriceIcon } from "@solar-icons/react/linear/tag-price";
import { useId, useState } from "react";
import type { ComponentType } from "react";

import { Viewport } from "../kit";

type Product = {
  id: string;
  name: string;
  detail: string;
  price: number;
  icon: ComponentType;
};

const products: Product[] = [
  {
    id: "pack",
    name: "Daypack, 28 L",
    detail: "Juniper green",
    price: 129,
    icon: BackpackIcon,
  },
  {
    id: "lamp",
    name: "Headlamp",
    detail: "400 lumens, rechargeable",
    price: 45,
    icon: FlashlightIcon,
  },
  {
    id: "map",
    name: "Topographic map set",
    detail: "Zion and Bryce Canyon",
    price: 24,
    icon: MapIcon,
  },
];

const deliveries = [
  { value: "standard", label: "Standard", detail: "5 to 7 days", price: 0 },
  { value: "express", label: "Express", detail: "2 business days", price: 14 },
  {
    value: "pickup",
    label: "Pick up",
    detail: "Springdale store, tomorrow",
    price: 0,
  },
];

const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

function Quantity({
  value,
  onChange,
  label,
}: {
  value: number;
  onChange: (value: number) => void;
  label: string;
}) {
  return (
    <ButtonGroup aria-label={`Quantity of ${label}`}>
      <Button
        variant="secondary"
        size="icon-sm"
        aria-label="Fewer"
        disabled={value <= 1}
        onClick={() => onChange(value - 1)}
      >
        <MinusIcon />
      </Button>
      <ButtonGroupText>{value}</ButtonGroupText>
      <Button
        variant="secondary"
        size="icon-sm"
        aria-label="More"
        onClick={() => onChange(value + 1)}
      >
        <AddIcon />
      </Button>
    </ButtonGroup>
  );
}

function Details({
  delivery,
  onDelivery,
}: {
  delivery: string;
  onDelivery: (value: string) => void;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-8">
      <FieldSet>
        <FieldLegend>Contact</FieldLegend>
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="checkout-email">Email</FieldLabel>
            <Input
              id="checkout-email"
              type="email"
              defaultValue="ibird@example.com"
            />
          </Field>
          <Field orientation="horizontal">
            <Checkbox id="checkout-news" />
            <FieldLabel htmlFor="checkout-news">
              Send me trail news and offers
            </FieldLabel>
          </Field>
        </FieldGroup>
      </FieldSet>

      <FieldSet>
        <FieldLegend>Shipping address</FieldLegend>
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="checkout-name">Full name</FieldLabel>
            <Input id="checkout-name" defaultValue="Isabella Bird" />
          </Field>
          <Field>
            <FieldLabel htmlFor="checkout-street">Street</FieldLabel>
            <Input id="checkout-street" placeholder="1 Zion Park Blvd" />
          </Field>
          <div className="grid gap-4 @xl:grid-cols-3">
            <Field>
              <FieldLabel htmlFor="checkout-city">City</FieldLabel>
              <Input id="checkout-city" placeholder="Springdale" />
            </Field>
            <Field>
              <FieldLabel htmlFor="checkout-state">State</FieldLabel>
              <Input id="checkout-state" placeholder="UT" />
            </Field>
            <Field>
              <FieldLabel htmlFor="checkout-zip">ZIP</FieldLabel>
              <Input id="checkout-zip" placeholder="84767" />
            </Field>
          </div>
        </FieldGroup>
      </FieldSet>

      <FieldSet>
        <FieldLegend>Delivery</FieldLegend>
        <RadioGroup
          value={delivery}
          onValueChange={(value) => onDelivery(String(value))}
        >
          {deliveries.map((option) => (
            <FieldLabel key={option.value} htmlFor={`delivery-${option.value}`}>
              <Field orientation="horizontal">
                <FieldContent>
                  <FieldTitle>{option.label}</FieldTitle>
                  <FieldDescription>
                    {option.detail} ·{" "}
                    {option.price === 0 ? "Free" : money.format(option.price)}
                  </FieldDescription>
                </FieldContent>
                <RadioGroupItem
                  id={`delivery-${option.value}`}
                  value={option.value}
                />
              </Field>
            </FieldLabel>
          ))}
        </RadioGroup>
      </FieldSet>

      <FieldSet>
        <FieldLegend>Payment</FieldLegend>
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="checkout-card">Card number</FieldLabel>
            <InputGroup>
              <InputGroupAddon>
                <CardIcon />
              </InputGroupAddon>
              <InputGroupInput
                id="checkout-card"
                inputMode="numeric"
                placeholder="1234 1234 1234 1234"
              />
            </InputGroup>
          </Field>
          <div className="grid gap-4 @xl:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="checkout-expiry">Expiry</FieldLabel>
              <Input id="checkout-expiry" placeholder="MM / YY" />
            </Field>
            <Field>
              <FieldLabel htmlFor="checkout-cvc">Security code</FieldLabel>
              <Input id="checkout-cvc" placeholder="CVC" />
            </Field>
          </div>
        </FieldGroup>
      </FieldSet>
    </div>
  );
}

function Summary({ shipping }: { shipping: number }) {
  const totalNoteId = useId();
  const [quantities, setQuantities] = useState<Record<string, number>>({
    pack: 1,
    lamp: 2,
    map: 1,
  });
  const subtotal = products.reduce(
    (sum, product) => sum + product.price * (quantities[product.id] ?? 0),
    0
  );
  // 7.75% tax on whole-dollar prices is 31/4 cents per dollar; work in cents to round exactly.
  const tax = Math.round((subtotal * 31) / 4) / 100;
  const total = subtotal + shipping + tax;
  const lines = [
    { label: "Subtotal", value: money.format(subtotal) },
    {
      label: "Shipping",
      value: shipping === 0 ? "Free" : money.format(shipping),
    },
    { label: "Estimated tax", value: money.format(tax) },
  ];
  return (
    <Card variant="filled">
      <CardHeader>
        <CardTitle>Order summary</CardTitle>
        <CardDescription>3 items</CardDescription>
      </CardHeader>
      <ItemGroup variant="list">
        {products.map((product) => {
          const Icon = product.icon;
          const quantity = quantities[product.id] ?? 0;
          return (
            <Item key={product.id}>
              <ItemMedia>
                <Mark size="xl">
                  <Icon />
                </Mark>
              </ItemMedia>
              <ItemContent>
                <ItemTitle>{product.name}</ItemTitle>
                <ItemDescription>{product.detail}</ItemDescription>
                <Quantity
                  label={product.name}
                  value={quantity}
                  onChange={(value) =>
                    setQuantities((previous) => ({
                      ...previous,
                      [product.id]: value,
                    }))
                  }
                />
              </ItemContent>
              <ItemActions>
                <ItemMeta>{money.format(product.price * quantity)}</ItemMeta>
              </ItemActions>
            </Item>
          );
        })}
      </ItemGroup>
      <CardContent>
        <InputGroup>
          <InputGroupAddon>
            <TagPriceIcon />
          </InputGroupAddon>
          <InputGroupInput
            placeholder="Gift card or code"
            aria-label="Discount code"
          />
        </InputGroup>
      </CardContent>
      <ItemGroup variant="list">
        {lines.map((line) => (
          <Item key={line.label} size="xs">
            <ItemContent>
              <ItemDescription>{line.label}</ItemDescription>
            </ItemContent>
            <ItemMeta>{line.value}</ItemMeta>
          </Item>
        ))}
        <Item size="xs">
          <ItemContent>
            <ItemTitle>Total</ItemTitle>
          </ItemContent>
          <ItemTitle>{money.format(total)}</ItemTitle>
        </Item>
      </ItemGroup>
      <CardContent>
        <Footnote id={totalNoteId}>
          Shipping and taxes are included in the total.
        </Footnote>
      </CardContent>
      <CardFooter>
        <Button size="lg" aria-describedby={totalNoteId}>
          <LockKeyholeIcon data-icon="inline-start" />
          Pay {money.format(total)}
        </Button>
      </CardFooter>
    </Card>
  );
}

/** A storefront checkout: contact, address, delivery and payment beside an order summary. */
export function CheckoutExample() {
  const [delivery, setDelivery] = useState("standard");
  const shipping =
    deliveries.find((option) => option.value === delivery)?.price ?? 0;
  return (
    <Viewport>
      <div className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-6">
        <SectionHeader size="lg">
          <SectionHeaderTitle>
            Juniper Supply
            <Badge variant="outline" icon={<LockKeyholeIcon />}>
              Secure checkout
            </Badge>
          </SectionHeaderTitle>
          <SectionHeaderAction>
            <Button variant="ghost" size="sm">
              Back to cart
            </Button>
          </SectionHeaderAction>
        </SectionHeader>
        <Separator />
        <div className="grid items-start gap-8 @3xl:grid-cols-[3fr_2fr]">
          <Details delivery={delivery} onDelivery={setDelivery} />
          <Summary shipping={shipping} />
        </div>
      </div>
    </Viewport>
  );
}
