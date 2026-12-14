using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using Microsoft.Xna.Framework.Input;

namespace Hackathon.Utility
{
    public class KeyboardControl
    {
        private KeyboardState lastKeyboardState, currentKeyboardState;
        private bool currentStateSet;

        public KeyboardControl()
        {
            lastKeyboardState = Keyboard.GetState();
            currentStateSet = false;
        }

        public bool KeyDown(Keys key)
        {
            GetState();
            return currentKeyboardState.IsKeyDown(key);
        }

        public bool KeyUp(Keys key)
        {
            GetState();
            return currentKeyboardState.IsKeyUp(key);
        }

        public bool KeyPressed(Keys key)
        {
            GetState();
            return currentKeyboardState.IsKeyDown(key) && lastKeyboardState.IsKeyUp(key);
        }

        public bool KeyReleased(Keys key)
        {
            GetState();
            return currentKeyboardState.IsKeyUp(key) && lastKeyboardState.IsKeyDown(key);
        }

        public void Update()
        {
            lastKeyboardState = Keyboard.GetState();
            currentStateSet = false;
        }

        private void GetState()
        {
            if (!currentStateSet)
            {
                currentKeyboardState = Keyboard.GetState();
                currentStateSet = true;
            }
        }
    }
}
