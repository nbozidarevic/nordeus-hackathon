using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using Microsoft.Xna.Framework;

namespace Hackathon
{
    class ControlPoint
    {

        public Vector2 Center;
        public float Radius;
        public int index;

        public ControlPoint(Vector2 center, float radius, int ind)
        {
            Center = center;
            Radius = radius;
            index = ind;
        }

        public bool Close(Vector2 point)
        {
            float dist = (point - Center).Length();

            return dist < Radius;
        }
    }
}
