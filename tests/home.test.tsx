import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Home from "../src/app/page";

describe("Ghani Store Home Page", () => {
  it("should display the store name", () => {
    render(<Home />);

    expect(
      screen.getByText("Ghani Store")
    ).toBeInTheDocument();
  });

  it("should display the welcome message", () => {
    render(<Home />);

    expect(
      screen.getByText("Selamat Datang di Ghani Store")
    ).toBeInTheDocument();
  });

  it("should display all four featured products", () => {
    render(<Home />);

    expect(screen.getByText("Indomie Goreng & Kuah")).toBeInTheDocument();
    expect(screen.getByText("Teh Botol Sosro")).toBeInTheDocument();
    expect(screen.getByText("Roti Aoka")).toBeInTheDocument();
    expect(screen.getByText("Air Mineral")).toBeInTheDocument();
  });

  it("should display product prices", () => {
    render(<Home />);

    expect(screen.getAllByText("Rp 5.000")).toHaveLength(2);
    expect(screen.getByText("Rp 3.000")).toBeInTheDocument();
    expect(screen.getByText("Rp 4.000")).toBeInTheDocument();
  });
});
