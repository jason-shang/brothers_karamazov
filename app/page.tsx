"use client";

import React, { useState, useEffect } from "react";
import CustomTimeline from "@/components/customTimeline";
import CharacterButton from "../components/characterButton";
import Link from "next/link";

export default function Home() {
  const [scene, setScene] = useState("scene1");
  const [character, setCharacter] = useState("");
  const [backgroundImageUrl, setBackgroundImageUrl] = useState("");
  const [buttonsOpacity, setButtonsOpacity] = useState(1); // New state for buttons opacity

  useEffect(() => {
    const newImageUrl = `/static/maps/${scene}.webp`;
    const backgroundImage = document.getElementById("background-image");
    if (backgroundImage) {
      backgroundImage.style.opacity = "0"; // Start fading out
      // Intentional: fade out now, swap the image once the CSS transition ends.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setButtonsOpacity(0); // Start fading out buttons
      setTimeout(() => {
        setBackgroundImageUrl(newImageUrl); // Update the URL after fade out
        backgroundImage.style.opacity = "1"; // Start fading in
        setButtonsOpacity(1); // Start fading in buttons
      }, 1000); // Match this delay with the CSS transition time
    }
  }, [scene]);

  return (
    <main>
      <Link
        href="/town"
        className="fixed top-4 right-4 z-20 rounded-full bg-black/70 px-4 py-2 text-sm font-medium text-amber-200 shadow-lg backdrop-blur hover:bg-black/85"
      >
        Walk the town (beta) →
      </Link>
      <div className="flex w-full min-h-screen">
        <div className="fixed top-0 left-0 w-1/5 min-h-screen z-10">
          <CustomTimeline scene={scene} setScene={setScene} />
        </div>
        <div
          className="absolute w-full h-full"
          style={{
            backgroundImage: `url('${backgroundImageUrl}')`,
            backgroundSize: "cover",
            backgroundRepeat: "no-repeat",
            transition: "opacity 1s ease-in-out",
            opacity: buttonsOpacity, // Apply dynamic opacity to background and buttons
          }}
          id="background-image"
        >
          {/* Render buttons based on time */}
          {scene === "scene1" && (
            <>
              <div
                style={{
                  top: "70%",
                  right: "45%",
                  position: "absolute",
                  transition: "opacity 1s ease-in-out",
                  opacity: buttonsOpacity,
                }}
              >
                <CharacterButton
                  scene={scene}
                  character={"Alyosha-roleplay"}
                  setCharacter={setCharacter}
                  url="/static/avatars/alyosha.png"
                />
              </div>

              <div
                style={{
                  top: "70%",
                  right: "50%",
                  position: "absolute",
                  transition: "opacity 1s ease-in-out",
                  opacity: buttonsOpacity,
                }}
              >
                <CharacterButton
                  scene={scene}
                  character={"Ivan-roleplay"}
                  setCharacter={setCharacter}
                  url="/static/avatars/ivan.png"
                />
              </div>

              <div
                style={{
                  top: "45%",
                  right: "65%",
                  position: "absolute",
                  transition: "opacity 1s ease-in-out",
                  opacity: buttonsOpacity,
                }}
              >
                <CharacterButton
                  scene={scene}
                  character={"Fyodor"}
                  setCharacter={setCharacter}
                  url="/static/avatars/fyodor.png"
                />
              </div>

              <div
                style={{
                  top: "30%",
                  right: "45%",
                  position: "absolute",
                  transition: "opacity 1s ease-in-out",
                  opacity: buttonsOpacity,
                }}
              >
                <CharacterButton
                  scene={scene}
                  character={"Father Zossima"}
                  setCharacter={setCharacter}
                  url="/static/avatars/zosima.png"
                />
              </div>
            </>
          )}

          {scene === "scene2" && (
            <>
              <div
                style={{
                  top: "50%",
                  right: "60%",
                  position: "absolute",
                  transition: "opacity 1s ease-in-out",
                  opacity: buttonsOpacity,
                }}
              >
                <CharacterButton
                  scene={scene}
                  character={"Alyosha"}
                  setCharacter={setCharacter}
                  url="/static/avatars/alyosha.png"
                />
              </div>

              <div
                style={{
                  top: "45%",
                  right: "12%",
                  position: "absolute",
                  transition: "opacity 1s ease-in-out",
                  opacity: buttonsOpacity,
                }}
              >
                <CharacterButton
                  scene={scene}
                  character={"Dmitry"}
                  setCharacter={setCharacter}
                  url="/static/avatars/dmitri.png"
                />
              </div>

              <div
                style={{
                  top: "50%",
                  right: "19%",
                  position: "absolute",
                  transition: "opacity 1s ease-in-out",
                  opacity: buttonsOpacity,
                }}
              >
                <CharacterButton
                  scene={scene}
                  character={"Grushenka"}
                  setCharacter={setCharacter}
                  url="/static/avatars/grushenka.png"
                />
              </div>
            </>
          )}

          {scene == "scene3" && (
            <>
              <div
                style={{
                  top: "50%",
                  right: "57%",
                  position: "absolute",
                  transition: "opacity 1s ease-in-out",
                  opacity: buttonsOpacity,
                }}
              >
                <CharacterButton
                  scene={scene}
                  character={"Ivan"}
                  setCharacter={setCharacter}
                  url="/static/avatars/ivan.png"
                />
              </div>

              <div
                className="z-40"
                style={{
                  top: "65%",
                  right: "30%",
                  position: "absolute",
                  transition: "opacity 1s ease-in-out",
                  opacity: buttonsOpacity,
                }}
              >
                <CharacterButton
                  scene={scene}
                  character={"Ivan's Devil"}
                  setCharacter={setCharacter}
                  url="/static/avatars/devil.png"
                />
              </div>

              <div
                style={{
                  top: "40%",
                  right: "70%",
                  position: "absolute",
                  transition: "opacity 1s ease-in-out",
                  opacity: buttonsOpacity,
                }}
              >
                <CharacterButton
                  scene={scene}
                  character={"Smerdyakov"}
                  setCharacter={setCharacter}
                  url="/static/avatars/smerdyakov.png"
                />
              </div>
            </>
          )}

          {scene == "scene4" && (
            <>
              <div
                style={{
                  top: "70%",
                  right: "37%",
                  position: "absolute",
                  transition: "opacity 1s ease-in-out",
                  opacity: buttonsOpacity,
                }}
              >
                <CharacterButton
                  scene={scene}
                  character={"Katerina"}
                  setCharacter={setCharacter}
                  url="/static/avatars/katerina.png"
                />
              </div>

              <div
                style={{
                  top: "55%",
                  right: "43%",
                  position: "absolute",
                  transition: "opacity 1s ease-in-out",
                  opacity: buttonsOpacity,
                }}
              >
                <CharacterButton
                  scene={scene}
                  character={"Dmitry"}
                  setCharacter={setCharacter}
                  url="/static/avatars/dmitri.png"
                />
              </div>

              <div
                style={{
                  top: "55%",
                  right: "53%",
                  position: "absolute",
                  transition: "opacity 1s ease-in-out",
                  opacity: buttonsOpacity,
                }}
              >
                <CharacterButton
                  scene={scene}
                  character={"Fetyukovich"}
                  setCharacter={setCharacter}
                  url="/static/avatars/fetyukovich.png"
                />
              </div>
            </>
          )}
          <button
            onClick={() =>
              window.open("https://www.buymeacoffee.com/jasonshang", "_blank")
            }
            className="transition duration-500 ease-in-out transform hover:scale-110"
            style={{
              position: "fixed",
              bottom: "5%",
              right: "5%",
              zIndex: 10,
              opacity: buttonsOpacity,
              transition: "opacity 1s ease-in-out, transform 0.5s ease-in-out",
              backgroundColor: "#FFDD00",
              color: "#000",
              padding: "10px 20px",
              borderRadius: "16px",
              border: "none",
              cursor: "pointer",
              fontFamily: "Poppins, sans-serif",
            }}
          >
            Enjoy the conversations? Consider supporting us in funding the project 🤗
          </button>
        </div>
      </div>
    </main>
  );
}
