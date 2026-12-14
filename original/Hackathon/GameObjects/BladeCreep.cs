using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using Microsoft.Xna.Framework.Graphics;
using Microsoft.Xna.Framework;
using Hackathon.Screens;

namespace Hackathon.GameObjects
{
    class BladeCreep : Creep
    {
        public BladeCreep(Texture2D texture, Texture2D overlay, Vector2 absolutePosition, Path path)
            : base(texture, overlay, absolutePosition, path, 100, 100)
        {
            speed = 4;
            range = Width/2;
            fFireChangeDelay = 0.25f;

            aaSprite.IsAnimating = true;
            aaSprite.iFrameCount = 30;
            aaSprite.FrameLength = 0.01f;
        }

        public override void Fire()
        {
            InGameScreen.player.health -= 5;
        }
    }
}
